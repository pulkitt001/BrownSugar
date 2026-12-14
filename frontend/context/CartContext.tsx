"use client";
import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { DiscountRule, DEFAULT_DISCOUNT_TIERS } from '@/app/api/discounts/route';

export type PackType = 'pack4' | 'pack6';

export type CartItem = {
  slug: string;
  productSlug?: string;
  name: string;
  price: number;
  mrp?: number;
  image: string;
  quantity: number;
  packType?: PackType | null;
  id?: string;
};

export interface NextTierInfo {
  rule: DiscountRule;
  amountNeeded: number;
  currentProgressPercent: number;
}

export interface AppliedDiscountDetail {
  rule: DiscountRule;
  amount: number;
  type: 'tier' | 'coupon' | 'automatic';
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: any) => void;
  updateQuantity: (slug: string, delta: number) => void;
  removeFromCart: (slug: string) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  mrpTotal: number;
  cartTotal: number;
  discountAmount: number;
  appliedDiscount: DiscountRule | null;
  appliedDiscounts: AppliedDiscountDetail[];
  tierDiscount: AppliedDiscountDetail | null;
  couponDiscount: AppliedDiscountDetail | null;
  nextTier: NextTierInfo | null;
  shippingCharge: number;
  finalTotal: number;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
  removeCoupon: () => void;
  clearCouponError: () => void;
  appliedCouponCode: string | null;
  couponError: string | null;
  activeDiscounts: DiscountRule[];
  refreshDiscounts: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const otherPackSlug = (productSlug: string, packType: PackType) =>
  `${productSlug}__${packType === 'pack4' ? 'pack6' : 'pack4'}`;

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [discounts, setDiscounts] = useState<DiscountRule[]>(DEFAULT_DISCOUNT_TIERS);
  const [isDiscountsLoaded, setIsDiscountsLoaded] = useState(false);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Fetch active discount rules from server
  const fetchDiscounts = useCallback(async () => {
    try {
      const res = await fetch('/api/discounts', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.discounts) && data.discounts.length > 0) {
          setDiscounts(data.discounts);
        }
      }
    } catch (err) {
      console.warn('[CartContext] Failed to fetch active discounts, using defaults', err);
    } finally {
      setIsDiscountsLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchDiscounts();
  }, [fetchDiscounts]);

  // Load cart and coupon from localStorage
  useEffect(() => {
    const savedCart = localStorage.getItem('brownsugar_cart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        const normalized = Array.isArray(parsed)
          ? parsed.map((item: any) => ({
              ...item,
              image: (item.image || '').replace(/\\/g, '/'),
            }))
          : [];
        setCartItems(normalized);
      } catch (e) {
        console.error("Cart parse error", e);
      }
    }

    const savedCoupon = localStorage.getItem('brownsugar_coupon');
    if (savedCoupon) {
      setAppliedCouponCode(savedCoupon.trim().toUpperCase());
    }

    setIsInitialized(true);
  }, []);

  // Save cart to localStorage
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('brownsugar_cart', JSON.stringify(cartItems));
    }
  }, [cartItems, isInitialized]);

  // Save coupon to localStorage
  useEffect(() => {
    if (isInitialized) {
      if (appliedCouponCode) {
        localStorage.setItem('brownsugar_coupon', appliedCouponCode);
      } else {
        localStorage.removeItem('brownsugar_coupon');
      }
    }
  }, [appliedCouponCode, isInitialized]);

  const addToCart = (product: any) => {
    setCartItems(prev => {
      const packType: PackType | null = product.packType || null;
      const productSlug = product.productSlug || product.slug?.replace(/__(pack4|pack6)$/, '') || product.slug;
      const cartSlug = packType ? `${productSlug}__${packType}` : productSlug;
      const qtyToAdd = product.quantity || 1;
      const image = (product.image || '').replace(/\\/g, '/');
      const replaceQuantity = !!product.replaceQuantity;

      let next = prev;
      if (packType) {
        const rivalSlug = otherPackSlug(productSlug, packType);
        next = prev.filter(item => item.slug !== rivalSlug);
      }

      const existing = next.find(item => item.slug === cartSlug);

      if (existing) {
        return next.map(item =>
          item.slug === cartSlug
            ? {
                ...item,
                quantity: replaceQuantity ? qtyToAdd : item.quantity + qtyToAdd,
                price: Number(product.price),
                mrp: product.mrp != null ? Number(product.mrp) : item.mrp,
                image: image || item.image,
                name: product.name || item.name,
                id: product.id || item.id,
              }
            : item
        );
      }

      return [
        ...next,
        {
          ...product,
          slug: cartSlug,
          productSlug,
          packType,
          quantity: qtyToAdd,
          price: Number(product.price),
          mrp: product.mrp != null ? Number(product.mrp) : undefined,
          image,
          id: product.id || productSlug,
        },
      ];
    });
  };

  const updateQuantity = (slug: string, delta: number) => {
    setCartItems(prev =>
      prev.flatMap(item => {
        if (item.slug !== slug) return [item];
        const nextQty = item.quantity + delta;
        if (nextQty < 1) return [];
        return [{ ...item, quantity: nextQty }];
      })
    );
  };

  const removeFromCart = (slug: string) => {
    setCartItems(prev => prev.filter(item => item.slug !== slug));
  };

  const clearCart = () => {
    setCartItems([]);
    setAppliedCouponCode(null);
    setCouponError(null);
  };

  const cartCount = cartItems.length;

  // Raw Item Subtotal (selling price * qty)
  const subtotal = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }, [cartItems]);

  // Raw MRP Total (honest calculation: if mrp is missing or <= price, use item.price)
  const mrpTotal = useMemo(() => {
    return cartItems.reduce((acc, item) => {
      const parsedMrp = item.mrp != null ? Number(item.mrp) : NaN;
      const itemMrp = !isNaN(parsedMrp) && parsedMrp > item.price ? parsedMrp : item.price;
      return acc + itemMrp * item.quantity;
    }, 0);
  }, [cartItems]);

  // Dynamic Discount Calculation with Additive Non-Overlapping Stacking
  const {
    appliedDiscounts,
    appliedDiscount,
    tierDiscount,
    couponDiscount,
    discountAmount,
    nextTier,
  } = useMemo(() => {
    if (subtotal <= 0 || discounts.length === 0) {
      return {
        appliedDiscounts: [],
        appliedDiscount: null,
        tierDiscount: null,
        couponDiscount: null,
        discountAmount: 0,
        nextTier: null,
      };
    }

    // Helper: calculate eligible subtotal for a specific rule
    const getEligibleSubtotal = (rule: DiscountRule) => {
      if (rule.applies_to === 'specific' && Array.isArray(rule.product_ids) && rule.product_ids.length > 0) {
        const pIds = new Set(rule.product_ids);
        return cartItems.reduce((acc, item) => {
          const match = pIds.has(item.id || '') || pIds.has(item.productSlug || '') || pIds.has(item.slug);
          return match ? acc + item.price * item.quantity : acc;
        }, 0);
      }
      return subtotal;
    };

    // Helper: calculate savings amount
    const calculateSavings = (rule: DiscountRule, eligibleSum: number) => {
      if (eligibleSum <= 0) return 0;
      if (rule.discount_type === 'percentage') {
        return Math.round((eligibleSum * rule.discount_value) / 100);
      }
      return Math.min(eligibleSum, rule.discount_value);
    };

    const details: AppliedDiscountDetail[] = [];
    let bestTierDetail: AppliedDiscountDetail | null = null;
    let couponDetail: AppliedDiscountDetail | null = null;

    // 1. Automatic Tier Rules (no coupon_code required, applies to all items)
    const autoTiers = discounts
      .filter(d => d.is_active && !d.coupon_code && d.applies_to === 'all')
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
      bestTierDetail = {
        rule: bestTierRule,
        amount: maxTierSavings,
        type: 'tier',
      };
      details.push(bestTierDetail);
    }

    // 2. Specific-Product Automatic Rules (no coupon_code required, applies to specific products)
    const specificAutoRules = discounts.filter(
      d => d.is_active && !d.coupon_code && d.applies_to === 'specific'
    );

    for (const rule of specificAutoRules) {
      const eligible = getEligibleSubtotal(rule);
      if (eligible >= rule.min_purchase_amount) {
        const savings = calculateSavings(rule, eligible);
        if (savings > 0) {
          details.push({
            rule,
            amount: savings,
            type: 'automatic',
          });
        }
      }
    }

    // 3. Customer Entered Manual Coupon Code (adds separately on top without overriding)
    if (appliedCouponCode) {
      const matchingCoupon = discounts.find(
        d => d.is_active && d.coupon_code && d.coupon_code.toUpperCase() === appliedCouponCode.toUpperCase()
      );

      if (matchingCoupon) {
        const eligible = getEligibleSubtotal(matchingCoupon);
        if (eligible >= matchingCoupon.min_purchase_amount) {
          const savings = calculateSavings(matchingCoupon, eligible);
          if (savings > 0) {
            couponDetail = {
              rule: matchingCoupon,
              amount: savings,
              type: 'coupon',
            };
            details.push(couponDetail);
          }
        }
      }
    }

    // Determine next unlockable volume tier (always calculated so progress bar stays visible)
    let upcomingTier: NextTierInfo | null = null;
    const higherTiers = autoTiers.filter(t => t.min_purchase_amount > subtotal);
    if (higherTiers.length > 0) {
      const target = higherTiers[0];
      const needed = Math.max(0, target.min_purchase_amount - subtotal);
      const progress = Math.min(100, Math.round((subtotal / target.min_purchase_amount) * 100));
      upcomingTier = {
        rule: target,
        amountNeeded: needed,
        currentProgressPercent: progress,
      };
    }

    // Sum all individual discounts, capped at subtotal
    const totalSavings = details.reduce((sum, d) => sum + d.amount, 0);
    const finalSavings = Math.min(subtotal, totalSavings);

    return {
      appliedDiscounts: details,
      appliedDiscount: bestTierRule || couponDetail?.rule || (details[0]?.rule ?? null),
      tierDiscount: bestTierDetail,
      couponDiscount: couponDetail,
      discountAmount: finalSavings,
      nextTier: upcomingTier,
    };
  }, [subtotal, cartItems, discounts, appliedCouponCode]);

  // Auto-validate and revoke applied coupon if minimum purchase or eligible item conditions are no longer met
  useEffect(() => {
    if (!isInitialized || !isDiscountsLoaded || !appliedCouponCode) {
      return;
    }

    // If cart is empty, remove coupon silently
    if (cartItems.length === 0) {
      setAppliedCouponCode(null);
      setCouponError(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('brownsugar_coupon');
      }
      return;
    }

    const matchingCoupon = discounts.find(
      d => d.is_active && d.coupon_code && d.coupon_code.toUpperCase() === appliedCouponCode.toUpperCase()
    );

    // If coupon no longer exists or is inactive
    if (!matchingCoupon) {
      setAppliedCouponCode(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('brownsugar_coupon');
      }
      setCouponError(`Coupon code "${appliedCouponCode}" is no longer active.`);
      return;
    }

    // Calculate eligible subtotal for this coupon
    const eligibleSubtotal = matchingCoupon.applies_to === 'specific' && Array.isArray(matchingCoupon.product_ids) && matchingCoupon.product_ids.length > 0
      ? cartItems.reduce((acc, item) => {
          const match = matchingCoupon.product_ids.includes(item.id || '') ||
                        matchingCoupon.product_ids.includes(item.productSlug || '') ||
                        matchingCoupon.product_ids.includes(item.slug);
          return match ? acc + item.price * item.quantity : acc;
        }, 0)
      : subtotal;

    // If specific products required and none present in cart
    if (matchingCoupon.applies_to === 'specific' && eligibleSubtotal <= 0) {
      setAppliedCouponCode(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('brownsugar_coupon');
      }
      setCouponError(`Coupon "${appliedCouponCode}" was removed because eligible items are no longer in your cart.`);
      return;
    }

    // If subtotal is below minimum purchase requirement
    if (eligibleSubtotal < matchingCoupon.min_purchase_amount) {
      setAppliedCouponCode(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('brownsugar_coupon');
      }
      setCouponError(
        `Coupon "${appliedCouponCode}" was removed because your order dropped below the minimum required amount of ₹${matchingCoupon.min_purchase_amount.toLocaleString('en-IN')}.`
      );
      return;
    }
  }, [cartItems, subtotal, discounts, appliedCouponCode, isInitialized, isDiscountsLoaded]);

  // Apply Coupon Code
  const applyCoupon = async (code: string): Promise<{ success: boolean; message: string }> => {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setCouponError('Please enter a coupon code.');
      return { success: false, message: 'Please enter a coupon code.' };
    }

    const found = discounts.find(
      d => d.is_active && d.coupon_code && d.coupon_code.toUpperCase() === cleaned
    );

    if (!found) {
      setCouponError(`Coupon code "${cleaned}" is invalid or expired.`);
      return { success: false, message: `Coupon code "${cleaned}" is invalid or expired.` };
    }

    const eligible = found.applies_to === 'specific' && Array.isArray(found.product_ids) && found.product_ids.length > 0
      ? cartItems.reduce((acc, item) => {
          const match = found.product_ids.includes(item.id || '') || found.product_ids.includes(item.productSlug || '') || found.product_ids.includes(item.slug);
          return match ? acc + item.price * item.quantity : acc;
        }, 0)
      : subtotal;

    if (eligible < found.min_purchase_amount) {
      const msg = `Code "${cleaned}" requires a minimum purchase of ₹${found.min_purchase_amount}.`;
      setCouponError(msg);
      return { success: false, message: msg };
    }

    // Check first-order eligibility on server before applying
    if (found.first_order_only) {
      try {
        const res = await fetch(`/api/discounts/check-eligibility?code=${encodeURIComponent(cleaned)}`, {
          credentials: 'include',
          cache: 'no-store',
        });
        const json = await res.json();
        if (!res.ok || !json.eligible) {
          const msg = json.message || `Coupon "${cleaned}" is valid only for your first order.`;
          setCouponError(msg);
          return { success: false, message: msg };
        }
      } catch {
        const msg = 'Unable to verify coupon eligibility right now. Please try again.';
        setCouponError(msg);
        return { success: false, message: msg };
      }
    }

    setAppliedCouponCode(cleaned);
    setCouponError(null);
    return { success: true, message: `Coupon "${cleaned}" applied successfully!` };
  };

  const removeCoupon = () => {
    setAppliedCouponCode(null);
    setCouponError(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('brownsugar_coupon');
    }
  };

  const clearCouponError = useCallback(() => {
    setCouponError(null);
  }, []);

  // Cart total after discount
  const cartTotal = Math.max(0, subtotal - discountAmount);

  // Dynamic Free Shipping (free above ₹500)
  const shippingCharge = cartTotal > 0 && cartTotal < 500 ? 40 : 0;
  const finalTotal = cartTotal + shippingCharge;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        subtotal,
        mrpTotal,
        cartTotal,
        discountAmount,
        appliedDiscount,
        appliedDiscounts,
        tierDiscount,
        couponDiscount,
        nextTier,
        shippingCharge,
        finalTotal,
        applyCoupon,
        removeCoupon,
        clearCouponError,
        appliedCouponCode,
        couponError,
        activeDiscounts: discounts,
        refreshDiscounts: fetchDiscounts,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

const defaultCartContext: CartContextType = {
  cartItems: [],
  addToCart: () => {},
  updateQuantity: () => {},
  removeFromCart: () => {},
  clearCart: () => {},
  cartCount: 0,
  subtotal: 0,
  mrpTotal: 0,
  cartTotal: 0,
  discountAmount: 0,
  appliedDiscount: null,
  appliedDiscounts: [],
  tierDiscount: null,
  couponDiscount: null,
  nextTier: null,
  shippingCharge: 0,
  finalTotal: 0,
  applyCoupon: async () => ({ success: false, message: 'Cart not initialized' }),
  removeCoupon: () => {},
  clearCouponError: () => {},
  appliedCouponCode: null,
  couponError: null,
  activeDiscounts: [],
  refreshDiscounts: async () => {},
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    if (process.env.NODE_ENV === 'development') {
      console.warn("useCart was accessed outside a CartProvider. Returning default fallback context.");
    }
    return defaultCartContext;
  }
  return context;
};
