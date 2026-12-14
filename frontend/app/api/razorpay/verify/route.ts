import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createShiprocketOrder } from '@/lib/shiprocket';
import { deductInventory, getAdminSupabase, validateAndCalculateOrder } from '@/lib/order-validator';

export async function POST(request: NextRequest) {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            amount,
            currency,
            items,
            shipping_address,
            shipping_charges,
            coupon_code
        } = await request.json();

        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        if (!keySecret) {
            console.error("[Razorpay Verify] CRITICAL ERROR: process.env.RAZORPAY_KEY_SECRET is missing!");
            return NextResponse.json({ error: 'Razorpay secret not configured' }, { status: 500 });
        }

        // 1. Constant-Time Signature Verification (prevents timing attacks)
        const bodyStr = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', keySecret)
            .update(bodyStr.toString())
            .digest('hex');

        const signatureBuffer = Buffer.from(razorpay_signature || '', 'utf-8');
        const expectedBuffer = Buffer.from(expectedSignature, 'utf-8');

        const isSignatureValid = signatureBuffer.length === expectedBuffer.length &&
            crypto.timingSafeEqual(signatureBuffer, expectedBuffer);

        if (!isSignatureValid) {
            console.error(`[Razorpay Verify] Signature mismatch!`);
            return NextResponse.json({ error: 'Invalid signature - Keys mismatched or corrupt' }, { status: 400 });
        }

        const adminSupabase = getAdminSupabase();

        // 2. Identify Authenticated User from session with DB fallback
        const cookieStore = await cookies();
        const userClient = createServerClient(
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

        const { data: { user } } = await userClient.auth.getUser();

        // 3. Check if an order already exists for this razorpay_order_id
        const { data: existingOrders } = await adminSupabase
            .from('orders')
            .select('*')
            .eq('razorpay_order_id', razorpay_order_id);

        const existingOrder = existingOrders && existingOrders.length > 0 ? existingOrders[0] : null;

        // Resilient user recovery: If mobile bank redirect dropped session cookies, recover user_id from pre-saved order
        const effectiveUserId = user?.id || existingOrder?.user_id;

        if (!effectiveUserId) {
            console.error("[Razorpay Verify] No active session and no pre-saved order found for:", razorpay_order_id);
            return NextResponse.json({ error: 'User session expired or not found' }, { status: 401 });
        }

        let orderData;
        let discountAmount = 0;

        if (existingOrder) {
            // Update the pending order to paid using admin client (bypasses RLS issues)
            console.log(`[Razorpay Verify] Upgrading existing pending order ${existingOrder.id} to paid`);
            const { data, error } = await adminSupabase
                .from('orders')
                .update({
                    status: 'paid',
                    razorpay_payment_id: razorpay_payment_id
                })
                .eq('id', existingOrder.id)
                .select();

            if (error) {
                console.error('Error updating existing order:', error);
                return NextResponse.json({ error: error.message }, { status: 500 });
            }
            orderData = data[0];

            // Extract discount amount if recorded
            try {
                const addr = typeof orderData.shipping_address === 'string'
                    ? JSON.parse(orderData.shipping_address)
                    : orderData.shipping_address;
                discountAmount = addr?.order_discounts?.discount_amount || 0;
            } catch { }
        } else {
            // Save from scratch if pre-save missed it
            console.log(`[Razorpay Verify] No pending order found. Inserting new paid order.`);
            const validation = await validateAndCalculateOrder(items, coupon_code, effectiveUserId);
            discountAmount = validation.discountAmount || 0;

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

            const { data, error } = await adminSupabase
                .from('orders')
                .insert([{
                    user_id: effectiveUserId,
                    amount: validation.valid ? validation.finalTotal : amount,
                    currency: currency || 'INR',
                    status: 'paid',
                    razorpay_order_id: razorpay_order_id,
                    razorpay_payment_id: razorpay_payment_id,
                    items: validation.valid ? validation.items : items,
                    shipping_address: enrichedShippingAddress
                }])
                .select();

            if (error) {
                console.error('Error inserting order:', error);
                return NextResponse.json({ error: error.message }, { status: 500 });
            }
            orderData = data[0];
        }

        // 4. Atomically Deduct Inventory Stock on Confirmed Payment
        const orderItemsToDeduct = orderData?.items || items || [];
        await deductInventory(orderItemsToDeduct);

        // 5. Try Shiprocket Sync
        try {
            const { data: profile } = await adminSupabase
                .from('profiles')
                .select('*')
                .eq('id', effectiveUserId)
                .maybeSingle();

            const shiprocketResponse = await createShiprocketOrder(
                orderData.id,
                profile,
                shipping_address || orderData.shipping_address,
                orderItemsToDeduct,
                orderData.amount || amount,
                shipping_charges || 0,
                'Prepaid',
                discountAmount
            );

            // If Shiprocket succeeded, save the IDs to Supabase
            if (shiprocketResponse && shiprocketResponse.order_id) {
                await adminSupabase
                    .from('orders')
                    .update({
                        shiprocket_order_id: String(shiprocketResponse.order_id),
                        shiprocket_shipment_id: String(shiprocketResponse.shipment_id)
                    })
                    .eq('id', orderData.id);
            }
        } catch (shiprocketError) {
            console.error("Shiprocket integration failed, but order was saved. Error:", shiprocketError);
        }

        return NextResponse.json({ success: true, order: orderData });

    } catch (error: any) {
        console.error('Error verifying payment:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
