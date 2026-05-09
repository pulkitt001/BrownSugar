import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createShiprocketOrder } from '@/lib/shiprocket';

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
            shipping_charges
        } = await request.json();

        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        if (!keySecret) {
            console.error("[Razorpay Verify Diagnostic] CRITICAL ERROR: process.env.RAZORPAY_KEY_SECRET is completely missing!");
            return NextResponse.json({ error: 'Razorpay secret not configured' }, { status: 500 });
        }

        // Safe mask logging to check if test vs live secret is loaded
        const maskedSecret = keySecret.substring(0, 4) + '***' + keySecret.substring(keySecret.length - 4);
        console.log(`[Razorpay Verify Diagnostic] Executing verification using Secret ending in: ${maskedSecret}`);

        // Verify Signature
        const bodyStr = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', keySecret)
            .update(bodyStr.toString())
            .digest('hex');

        console.log("[Razorpay Verify Diagnostic] Generated Signature:", expectedSignature);
        console.log("[Razorpay Verify Diagnostic] Received Signature:", razorpay_signature);

        if (expectedSignature !== razorpay_signature) {
            console.error(`[Razorpay Verify Diagnostic] SIGNATURE MISMATCH! The provided secret (${maskedSecret}) did not generate a matching signature. Ensure LIVE secrets are in use if testing LIVE.`);
            return NextResponse.json({ error: 'Invalid signature - Keys mismatched or corrupt' }, { status: 400 });
        }

        // Get User
        const cookieStore = await cookies();
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll()
                    },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            )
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

        // Check if an order already exists for this razorpay_order_id
        const { data: existingOrders, error: selectError } = await supabase
            .from('orders')
            .select('id, status')
            .eq('razorpay_order_id', razorpay_order_id);

        const existingOrder = existingOrders && existingOrders.length > 0 ? existingOrders[0] : null;

        let orderData;

        if (existingOrder) {
            // Update the pending order to paid
            console.log(`[Razorpay Verify] Upgrading existing pending order ${existingOrder.id} to paid`);
            const { data, error } = await supabase
                .from('orders')
                .update({
                    status: 'paid',
                    razorpay_payment_id: razorpay_payment_id
                })
                .eq('id', existingOrder.id)
                .select(); // Removed .single() to avoid coercion errors

            if (error) {
                console.error('Error updating existing order:', error);
                return NextResponse.json({ error: error.message }, { status: 500 });
            }
            
            if (!data || data.length === 0) {
                 console.error('Update returned 0 rows! This usually means Row Level Security (RLS) blocked the UPDATE.');
                 return NextResponse.json({ error: 'Database security policy blocked the order update. Please run the RLS fix script.' }, { status: 500 });
            }
            orderData = data[0];
        } else {
            // Save from scratch if pre-save missed it
            console.log(`[Razorpay Verify] No pending order found. Inserting new order.`);
            const { data, error } = await supabase
                .from('orders')
                .insert([{
                    user_id: user.id,
                    amount: amount,
                    currency: currency,
                    status: 'paid',
                    razorpay_order_id: razorpay_order_id,
                    razorpay_payment_id: razorpay_payment_id,
                    items: items,
                    shipping_address: shipping_address
                }])
                .select(); // Removed .single() to avoid coercion errors

            if (error) {
                console.error('Error forcefully inserting order:', error);
                return NextResponse.json({ error: error.message }, { status: 500 });
            }
            
            if (!data || data.length === 0) {
                 console.error('Insert returned 0 rows! RLS blocked it.');
                 return NextResponse.json({ error: 'Database security policy blocked the order creation.' }, { status: 500 });
            }
            orderData = data[0];
        }

        // Try Shiprocket Sync
        try {
            // Fetch User Profile for Shiprocket Details
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', user.id)
              .single();

            const shiprocketResponse = await createShiprocketOrder(
              orderData.id,
              profile,
              shipping_address,
              items,
              amount,
              shipping_charges,
              'Prepaid'
            );

            // If Shiprocket succeeded, save the IDs to Supabase
            if (shiprocketResponse && shiprocketResponse.order_id) {
                await supabase
                    .from('orders')
                    .update({
                        shiprocket_order_id: String(shiprocketResponse.order_id),
                        shiprocket_shipment_id: String(shiprocketResponse.shipment_id)
                    })
                    .eq('id', orderData.id);
            }
        } catch (shiprocketError) {
            console.error("Shiprocket integration failed, but order was saved. Error:", shiprocketError);
            // We don't fail the checkout if Shiprocket fails, just log it. Admin can sync later if needed.
        }

        return NextResponse.json({ success: true, order: orderData });

    } catch (error: any) {
        console.error('Error verifying payment:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
