import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export interface DiscountRule {
  id: string;
  name: string;
  description?: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_purchase_amount: number;
  applies_to: 'all' | 'specific';
  product_ids: string[];
  coupon_code?: string | null;
  first_order_only?: boolean;
  is_active: boolean;
  display_type: 'percentage' | 'rupee' | 'both';
  priority?: number;
}

// Default dynamic fallback tiers matching user's specification
export const DEFAULT_DISCOUNT_TIERS: DiscountRule[] = [
  {
    id: 'tier-1',
    name: 'Additional 10% OFF above ₹3,000',
    description: 'Unlock extra 10% discount on cart subtotal above ₹3,000',
    discount_type: 'percentage',
    discount_value: 10,
    min_purchase_amount: 3000,
    applies_to: 'all',
    product_ids: [],
    coupon_code: null,
    is_active: true,
    display_type: 'both',
    priority: 1,
  },
  {
    id: 'tier-2',
    name: 'Additional 20% OFF above ₹5,000',
    description: 'Unlock extra 20% discount on cart subtotal above ₹5,000',
    discount_type: 'percentage',
    discount_value: 20,
    min_purchase_amount: 5000,
    applies_to: 'all',
    product_ids: [],
    coupon_code: null,
    is_active: true,
    display_type: 'both',
    priority: 2,
  },
  {
    id: 'tier-3',
    name: 'Additional 30% OFF above ₹10,000',
    description: 'Unlock extra 30% discount on cart subtotal above ₹10,000',
    discount_type: 'percentage',
    discount_value: 30,
    min_purchase_amount: 10000,
    applies_to: 'all',
    product_ids: [],
    coupon_code: null,
    is_active: true,
    display_type: 'both',
    priority: 3,
  },
];

let cachedDiscounts: { data: DiscountRule[]; timestamp: number } | null = null;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

export function invalidatePublicDiscountsCache() {
  cachedDiscounts = null;
}

// 🔹 GET: Active discounts for storefront
export async function GET() {
  const now = Date.now();
  if (cachedDiscounts && (now - cachedDiscounts.timestamp < CACHE_TTL_MS)) {
    return NextResponse.json({
      discounts: cachedDiscounts.data,
      source: 'memory_cache',
    });
  }

  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('discounts')
      .select('*')
      .eq('is_active', true)
      .order('min_purchase_amount', { ascending: true });

    if (error) {
      console.warn('[api/discounts] using default fallback tiers:', error.message);
      return NextResponse.json({
        discounts: cachedDiscounts?.data || DEFAULT_DISCOUNT_TIERS,
        source: 'default_fallback',
      });
    }

    if (!data || data.length === 0) {
      return NextResponse.json({
        discounts: DEFAULT_DISCOUNT_TIERS,
        source: 'default_fallback',
      });
    }

    const formatted: DiscountRule[] = data.map((d: any) => ({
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

    cachedDiscounts = { data: formatted, timestamp: now };

    return NextResponse.json({
      discounts: formatted,
      source: 'database',
    });
  } catch (err: any) {
    console.warn('[api/discounts] network issue, using cached/fallback tiers:', err.message || err);
    return NextResponse.json({
      discounts: cachedDiscounts?.data || DEFAULT_DISCOUNT_TIERS,
      source: 'default_fallback',
    });
  }
}
