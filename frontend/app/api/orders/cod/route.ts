import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createShiprocketOrder } from '@/lib/shiprocket';
import { validateAndCalculateOrder, deductInventory, getAdminSupabase } from '@/lib/order-validator';

export async function POST(request: NextRequest) {
    try {
        const {
            currency,
            items,
            shipping_address,
            coupon_code
        } = await request.json();

        // 1. Get User
        const cookieStore = await cookies();
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll();
                    },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            );
                        } catch {
                            // Ignored 
                        }
                    },
                },
            }
        );

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'User must be logged in to save order' }, { status: 401 });
        }

        // 2. Validate items, recalculate verified amount, check stock & first-order coupon eligibility
        const validation = await validateAndCalculateOrder(items, coupon_code, user.id);
        if (!validation.valid) {
            return NextResponse.json({ error: validation.error || 'Cart validation failed' }, { status: 400 });
        }

        const adminSupabase = getAdminSupabase();
        const verifiedAmount = validation.finalTotal;
        const verifiedShipping = validation.shippingCharge;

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

        // 3. Save Order with elevated privileges
        const { data, error } = await adminSupabase
            .from('orders')
            .insert([
                {
                    user_id: user.id,
                    amount: verifiedAmount,
                    currency: currency || 'INR',
                    status: 'pending',
                    razorpay_order_id: `COD_ORDER_${Date.now()}`,
                    razorpay_payment_id: 'COD',
                    items: validation.items,
                    shipping_address: enrichedShippingAddress
                },
            ])
            .select()
            .single();

        if (error) {
            console.error('Error saving COD order:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // 4. Atomically deduct inventory stock
        await deductInventory(validation.items);

        // 5. Try Shiprocket Sync
        try {
            const { data: profile } = await adminSupabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            const shiprocketResponse = await createShiprocketOrder(
                data.id,
                profile,
                shipping_address,
                validation.items,
                verifiedAmount,
                verifiedShipping,
                'COD',
                validation.discountAmount || 0
            );

            // If Shiprocket succeeded, save the IDs to Supabase
            if (shiprocketResponse && shiprocketResponse.order_id) {
                await adminSupabase
                    .from('orders')
                    .update({
                        shiprocket_order_id: String(shiprocketResponse.order_id),
                        shiprocket_shipment_id: String(shiprocketResponse.shipment_id)
                    })
                    .eq('id', data.id);
            }
        } catch (shiprocketError) {
            console.error("Shiprocket integration failed, but order was saved. Error:", shiprocketError);
        }

        return NextResponse.json({ success: true, order: data });

    } catch (error: any) {
        console.error('Error processing COD order:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}

