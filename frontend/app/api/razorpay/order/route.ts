import Razorpay from 'razorpay';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { validateAndCalculateOrder, getAdminSupabase } from '@/lib/order-validator';

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { currency, items, shipping_address, coupon_code } = body;

        // 1. Identify user (used for pre-saving pending order & first-order coupon eligibility)
        const cookieStore = await cookies();
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() { return cookieStore.getAll() },
                    setAll(cookiesToSet) {
                        try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } catch {}
                    },
                },
            }
        );

        const { data: { user } } = await supabase.auth.getUser();

        // 2. Recalculate price from DB, check stock & first-order coupon eligibility
        const validation = await validateAndCalculateOrder(items, coupon_code, user?.id);
        if (!validation.valid) {
            return NextResponse.json(
                { error: validation.error || 'Cart validation failed' },
                { status: 400 }
            );
        }

        const verifiedAmount = validation.finalTotal;

        // 3. Razorpay amount strictly in integer paise
        const options = {
            amount: Math.round(verifiedAmount * 100),
            currency: currency || 'INR',
            receipt: 'rcpt_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
        };

        const razorpayOrder = await razorpay.orders.create(options);

        // 4. Pre-save order as PENDING using admin client so it is never dropped by RLS
        try {
            if (user) {
                const adminSupabase = getAdminSupabase();

                const discountMeta = {
                    subtotal: validation.subtotal,
                    discount_amount: validation.discountAmount,
                    coupon_code: validation.couponCode || null,
                    applied_discounts: (validation.appliedDiscounts || []).map((d: any) => ({
                        id: d.rule.id,
                        name: d.rule.name,
                        coupon_code: d.rule.coupon_code || null,
                        discount_type: d.rule.discount_type,
                        discount_value: d.rule.discount_value,
                        amount: d.amount,
                        type: d.type,
                    })),
                };

                const enrichedShippingAddress = {
                    ...(shipping_address || {}),
                    order_discounts: discountMeta,
                };

                const { error: dbError } = await adminSupabase.from('orders').insert([
                    {
                        user_id: user.id,
                        amount: verifiedAmount,
                        currency: currency || 'INR',
                        status: 'pending',
                        items: validation.items,
                        shipping_address: enrichedShippingAddress,
                        razorpay_order_id: razorpayOrder.id,
                    }
                ]);
                if (dbError) {
                   console.error("Non-fatal Supabase Pre-Save Error:", dbError);
                }
            }
        } catch (dbErr) {
            console.error("Failed to pre-save pending order:", dbErr);
        }

        return NextResponse.json({
            ...razorpayOrder,
            verified_amount: verifiedAmount,
        });
    } catch (error: any) {
        console.error('Error creating Razorpay order:', error);
        return NextResponse.json(
            { error: 'Error creating order: ' + error.message },
            { status: 500 }
        );
    }
}

