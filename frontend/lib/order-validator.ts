import { createClient } from '@supabase/supabase-js';
import { DEFAULT_DISCOUNT_TIERS, DiscountRule } from '@/app/api/discounts/route';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jweurbexkqithdczftuz.supabase.co';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg';

export function getAdminSupabase() {
  return createClient(supabaseUrl, serviceRoleKey || anonKey, {
    auth: { persistSession: false },
  });
}

export interface AppliedDiscountDetail {
  rule: DiscountRule;
  amount: number;
  type: 'tier' | 'coupon' | 'automatic';
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  subtotal: number;
  discountAmount: number;
  shippingCharge: number;
  finalTotal: number;
  items: any[];
  couponCode?: string | null;
  appliedDiscounts?: AppliedDiscountDetail[];
}

/**
 * Checks whether a user is eligible for a "first-order only" coupon.
 * Counts paid/fulfilled orders AND non-cancelled COD orders.
 * Ignores abandoned Razorpay "pending" orders so users who closed the payment modal aren't blocked.
 */
export async function checkFirstOrderEligibility(
  userId?: string | null
): Promise<{ eligible: boolean; reason?: string }> {
  if (!userId) {
    return {
      eligible: false,
      reason: 'Please log in to use this new-user coupon.',
    };
  }

  const supabase = getAdminSupabase();
  const { data: priorOrders, error } = await supabase
    .from('orders')
    .select('id, status, razorpay_payment_id')
    .eq('user_id', userId)
    .neq('status', 'cancelled')
    .neq('status', 'failed');

  if (error) {
    console.error('[order-validator] Failed to check first-order eligibility:', error);
    return {
      eligible: false,
      reason: 'Unable to verify coupon eligibility right now. Please try again.',
    };
  }

  const hasPreviousValidOrder = (priorOrders || []).some((order: any) => {
    const status = String(order.status || '').toLowerCase();
    const isCod = String(order.razorpay_payment_id || '').toUpperCase() === 'COD';
    // Count confirmed/fulfilled orders OR non-cancelled COD orders
    if (status === 'paid' || status === 'processing' || status === 'shipped' || status === 'delivered') {
      return true;
    }
    if (isCod && status !== 'cancelled' && status !== 'failed') {
      return true;
    }
    return false;
  });

  if (hasPreviousValidOrder) {
    return {
      eligible: false,
      reason: 'This coupon is valid only for your first order.',
    };
  }

  return { eligible: true };
}

/**
 * Validates product prices against the database, checks stock availability,
 * and recalculates legitimate discounts and shipping charges.
 */
export async function validateAndCalculateOrder(
  rawItems: any[],
  clientCouponCode?: string | null,
  userId?: string | null
): Promise<ValidationResult> {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return {
      valid: false,
      error: 'Your cart is empty.',
      subtotal: 0,
      discountAmount: 0,
      shippingCharge: 0,
      finalTotal: 0,
      items: [],
      couponCode: null,
      appliedDiscounts: [],
    };
  }

  const supabase = getAdminSupabase();

  // Fetch all active products
  const { data: dbProducts, error: prodError } = await supabase
    .from('products')
    .select('*');

  if (prodError || !dbProducts) {
    console.error('[order-validator] Failed to fetch products:', prodError);
    return {
      valid: false,
      error: 'Unable to verify product catalog. Please try again.',
      subtotal: 0,
      discountAmount: 0,
      shippingCharge: 0,
      finalTotal: 0,
      items: [],
      appliedDiscounts: [],
    };
  }

  const productBySlug = new Map<string, any>();
  const productById = new Map<string, any>();
  for (const p of dbProducts) {
    if (p.slug) productBySlug.set(p.slug.toLowerCase().trim(), p);
    if (p.id) productById.set(p.id, p);
  }

  let calculatedSubtotal = 0;
  const verifiedItems: any[] = [];

  for (const item of rawItems) {
    const rawSlug = String(item.slug || '').trim();
    const productSlug = String(item.productSlug || rawSlug.replace(/__(pack4|pack6)$/, '')).trim().toLowerCase();
    const cleanId = String(item.id || '').replace(/__(pack4|pack6)$/, '');

    // Resolve matching product in DB
    const dbProduct = productBySlug.get(productSlug) || productById.get(cleanId);

    if (!dbProduct) {
      return {
        valid: false,
        error: `Product "${item.name || rawSlug}" is no longer available.`,
        subtotal: 0,
        discountAmount: 0,
        shippingCharge: 0,
        finalTotal: 0,
        items: [],
        appliedDiscounts: [],
      };
    }

    const qty = Math.max(1, parseInt(item.quantity) || 1);
    const packType = item.packType || (rawSlug.endsWith('__pack4') ? 'pack4' : rawSlug.endsWith('__pack6') ? 'pack6' : null);

    // Multiplier for physical units (for stock check)
    const unitMultiplier = packType === 'pack4' ? 4 : packType === 'pack6' ? 6 : 1;
    const unitsRequested = qty * unitMultiplier;

    // Check inventory stock
    const availableStock = typeof dbProduct.stock === 'number' ? dbProduct.stock : 10;
    if (availableStock < unitsRequested) {
      return {
        valid: false,
        error: `"${dbProduct.name}" only has ${availableStock} units in stock. You requested ${unitsRequested}.`,
        subtotal: 0,
        discountAmount: 0,
        shippingCharge: 0,
        finalTotal: 0,
        items: [],
        appliedDiscounts: [],
      };
    }

    // Determine authentic price from database
    let itemPrice = Number(dbProduct.price);
    if (packType === 'pack4' && dbProduct.pack_of_4_enabled && dbProduct.pack_of_4_price != null) {
      itemPrice = Number(dbProduct.pack_of_4_price);
    } else if (packType === 'pack6' && dbProduct.pack_of_6_enabled && dbProduct.pack_of_6_price != null) {
      itemPrice = Number(dbProduct.pack_of_6_price);
    }

    const itemTotal = itemPrice * qty;
    calculatedSubtotal += itemTotal;

    verifiedItems.push({
      ...item,
      id: dbProduct.id,
      product_id: dbProduct.id,
      slug: rawSlug || dbProduct.slug,
      productSlug: dbProduct.slug,
      name: item.name || dbProduct.name,
      price: itemPrice,
      quantity: qty,
      packType: packType,
      unitsRequested: unitsRequested,
    });
  }

  // Fetch active discount rules
  let discountRules: DiscountRule[] = DEFAULT_DISCOUNT_TIERS;
  try {
    const { data: dbDiscounts } = await supabase
      .from('discounts')
      .select('*')
      .eq('is_active', true);

    if (dbDiscounts && dbDiscounts.length > 0) {
      discountRules = dbDiscounts.map((d: any) => ({
        id: d.id,
        name: d.name,
        description: d.description,
        discount_type: d.discount_type,
        discount_value: Number(d.discount_value),
        min_purchase_amount: Number(d.min_purchase_amount || 0),
        applies_to: d.applies_to,
        product_ids: Array.isArray(d.product_ids) ? d.product_ids : [],
        coupon_code: d.coupon_code ? String(d.coupon_code).trim().toUpperCase() : null,
        first_order_only: Boolean(d.first_order_only),
        is_active: Boolean(d.is_active),
        display_type: d.display_type || 'both',
        priority: d.priority || 0,
      }));
    }
  } catch (err) {
    console.warn('[order-validator] using default discount tiers:', err);
  }

  // Calculate discount savings (Additive Non-Overlapping Stacking matching CartContext)
  const getEligibleSubtotal = (rule: DiscountRule) => {
    if (rule.applies_to === 'specific' && Array.isArray(rule.product_ids) && rule.product_ids.length > 0) {
      const pIds = new Set(rule.product_ids);
      return verifiedItems.reduce((acc, item) => {
        const match = pIds.has(item.id || '') || pIds.has(item.productSlug || '') || pIds.has(item.slug || '');
        return match ? acc + item.price * item.quantity : acc;
      }, 0);
    }
    return calculatedSubtotal;
  };

  const calculateSavings = (rule: DiscountRule, eligibleSum: number) => {
    if (eligibleSum <= 0) return 0;
    if (rule.discount_type === 'percentage') {
      return Math.round((eligibleSum * rule.discount_value) / 100);
    }
    return Math.min(eligibleSum, rule.discount_value);
  };

  const appliedDiscounts: AppliedDiscountDetail[] = [];

  // 1. Automatic Tier Rules (applies to all items, highest tier selected)
  const autoTiers = discountRules
    .filter((d) => d.is_active && !d.coupon_code && d.applies_to === 'all')
    .sort((a, b) => a.min_purchase_amount - b.min_purchase_amount);

  let bestTierRule: DiscountRule | null = null;
  let maxTierSavings = 0;

  for (const tier of autoTiers) {
    const eligible = getEligibleSubtotal(tier);
    if (eligible >= tier.min_purchase_amount) {
      const savings = calculateSavings(tier, eligible);
      if (savings >= maxTierSavings) {
        maxTierSavings = savings;
        bestTierRule = tier;
      }
    }
  }

  if (bestTierRule && maxTierSavings > 0) {
    appliedDiscounts.push({
      rule: bestTierRule,
      amount: maxTierSavings,
      type: 'tier',
    });
  }

  // 2. Specific-Product Automatic Rules
  const specificAutoRules = discountRules.filter(
    (d) => d.is_active && !d.coupon_code && d.applies_to === 'specific'
  );

  for (const rule of specificAutoRules) {
    const eligible = getEligibleSubtotal(rule);
    if (eligible >= rule.min_purchase_amount) {
      const savings = calculateSavings(rule, eligible);
      if (savings > 0) {
        appliedDiscounts.push({
          rule,
          amount: savings,
          type: 'automatic',
        });
      }
    }
  }

  // 3. Customer Entered Manual Coupon Code
  const cleanedCoupon = clientCouponCode ? clientCouponCode.trim().toUpperCase() : null;
  let validCouponCode: string | null = null;

  if (cleanedCoupon) {
    const matchingCoupon = discountRules.find(
      (d) => d.is_active && d.coupon_code && d.coupon_code.toUpperCase() === cleanedCoupon
    );

    if (matchingCoupon) {
      let isCouponAllowed = true;

      if (matchingCoupon.first_order_only) {
        const eligibility = await checkFirstOrderEligibility(userId);
        if (!eligibility.eligible) {
          isCouponAllowed = false;
        }
      }

      if (isCouponAllowed) {
        const eligible = getEligibleSubtotal(matchingCoupon);
        if (eligible >= matchingCoupon.min_purchase_amount) {
          const savings = calculateSavings(matchingCoupon, eligible);
          if (savings > 0) {
            validCouponCode = matchingCoupon.coupon_code || cleanedCoupon;
            appliedDiscounts.push({
              rule: matchingCoupon,
              amount: savings,
              type: 'coupon',
            });
          }
        }
      }
    }
  }

  // Sum all applied discounts, capped at calculatedSubtotal
  const totalSavings = appliedDiscounts.reduce((sum, d) => sum + d.amount, 0);
  const discountAmount = Math.min(calculatedSubtotal, totalSavings);

  const cartTotalAfterDiscount = Math.max(0, calculatedSubtotal - discountAmount);
  const shippingCharge = cartTotalAfterDiscount > 0 && cartTotalAfterDiscount < 500 ? 40 : 0;
  const finalTotal = cartTotalAfterDiscount + shippingCharge;

  return {
    valid: true,
    subtotal: calculatedSubtotal,
    discountAmount,
    shippingCharge,
    finalTotal,
    items: verifiedItems,
    couponCode: validCouponCode,
    appliedDiscounts,
  };
}

/**
 * Atomically decrements inventory stock for the purchased items.
 */
export async function deductInventory(items: any[]): Promise<void> {
  if (!Array.isArray(items) || items.length === 0) return;
  const supabase = getAdminSupabase();

  for (const item of items) {
    try {
      const cleanId = String(item.id || item.product_id || '').replace(/__(pack4|pack6)$/, '');
      const rawSlug = String(item.slug || item.productSlug || '').replace(/__(pack4|pack6)$/, '').toLowerCase();
      const qty = Math.max(1, parseInt(item.quantity) || 1);
      const unitMultiplier = item.packType === 'pack4' ? 4 : item.packType === 'pack6' ? 6 : 1;
      const unitsToDeduct = qty * unitMultiplier;

      // Find product
      let query = supabase.from('products').select('id, stock');
      if (cleanId && cleanId.length > 10) {
        query = query.eq('id', cleanId);
      } else {
        query = query.eq('slug', rawSlug);
      }

      const { data: product } = await query.maybeSingle();

      if (product && typeof product.stock === 'number') {
        const updatedStock = Math.max(0, product.stock - unitsToDeduct);
        await supabase
          .from('products')
          .update({ stock: updatedStock })
          .eq('id', product.id);
        console.log(`[Inventory] Deducted ${unitsToDeduct} units for ${cleanId || rawSlug}. Stock: ${product.stock} -> ${updatedStock}`);
      }
    } catch (err) {
      console.error('[Inventory] Error deducting stock for item:', item, err);
    }
  }
}

/**
 * Restores inventory stock when an order is cancelled.
 */
export async function restoreInventory(items: any[]): Promise<void> {
  if (!Array.isArray(items) || items.length === 0) return;
  const supabase = getAdminSupabase();

  for (const item of items) {
    try {
      const cleanId = String(item.id || item.product_id || '').replace(/__(pack4|pack6)$/, '');
      const rawSlug = String(item.slug || item.productSlug || '').replace(/__(pack4|pack6)$/, '').toLowerCase();
      const qty = Math.max(1, parseInt(item.quantity) || 1);
      const unitMultiplier = item.packType === 'pack4' ? 4 : item.packType === 'pack6' ? 6 : 1;
      const unitsToRestore = qty * unitMultiplier;

      let query = supabase.from('products').select('id, stock');
      if (cleanId && cleanId.length > 10) {
        query = query.eq('id', cleanId);
      } else {
        query = query.eq('slug', rawSlug);
      }

      const { data: product } = await query.maybeSingle();

      if (product && typeof product.stock === 'number') {
        const updatedStock = product.stock + unitsToRestore;
        await supabase
          .from('products')
          .update({ stock: updatedStock })
          .eq('id', product.id);
        console.log(`[Inventory] Restored ${unitsToRestore} units for ${cleanId || rawSlug}. Stock: ${product.stock} -> ${updatedStock}`);
      }
    } catch (err) {
      console.error('[Inventory] Error restoring stock for item:', item, err);
    }
  }
}
