import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminSupabase, deductInventory } from '@/lib/order-validator';
import { createShiprocketOrder } from '@/lib/shiprocket';

export async function POST(req: NextRequest) {
    try {
        const bodyText = await req.text();
        const signature = req.headers.get('x-razorpay-signature');
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

        // If Webhook secret isn't configured, warn clearly
        if (!webhookSecret) {
            console.warn('[Razorpay Webhook] Webhook secret not configured in RAZORPAY_WEBHOOK_SECRET. Ignoring request.');
            return NextResponse.json({ success: true, message: 'Unconfigured secret' });
        }

        if (!signature) {
            return NextResponse.json({ error: 'Missing Signature' }, { status: 400 });
        }

        // Validate signature using constant-time comparison
        const expectedSignature = crypto
            .createHmac('sha256', webhookSecret)
            .update(bodyText)
            .digest('hex');

        const signatureBuffer = Buffer.from(signature, 'utf-8');
        const expectedBuffer = Buffer.from(expectedSignature, 'utf-8');

        const isSignatureValid = signatureBuffer.length === expectedBuffer.length &&
            crypto.timingSafeEqual(signatureBuffer, expectedBuffer);

        if (!isSignatureValid) {
            console.error('[Razorpay Webhook] Invalid signature mismatch!');
            return NextResponse.json({ error: 'Invalid Signature' }, { status: 400 });
        }

        const event = JSON.parse(bodyText);
        const supabaseAdmin = getAdminSupabase();

        // Handle payment capture / order paid events
        if (event.event === 'order.paid' || event.event === 'payment.captured') {
            let razorpay_order_id: string | undefined;
            let razorpay_payment_id: string | undefined;

            if (event.event === 'order.paid') {
                const orderEntity = event.payload?.order?.entity;
                if (!orderEntity) return NextResponse.json({ success: true });
                razorpay_order_id = orderEntity.id;
            }

            if (event.event === 'payment.captured') {
                const paymentEntity = event.payload?.payment?.entity;
                if (!paymentEntity) return NextResponse.json({ success: true });
                razorpay_order_id = paymentEntity.order_id;
                razorpay_payment_id = paymentEntity.id;
            }

            if (razorpay_order_id) {
                console.log(`[Razorpay Webhook] Received ${event.event} for order ${razorpay_order_id}`);

                // Fetch the order to check if it was still pending
                const { data: existingOrder } = await supabaseAdmin
                    .from('orders')
                    .select('*')
                    .eq('razorpay_order_id', razorpay_order_id)
                    .maybeSingle();

                if (existingOrder && existingOrder.status === 'pending') {
                    // 1. Update order status to paid
                    await supabaseAdmin
                        .from('orders')
                        .update({
                            status: 'paid',
                            ...(razorpay_payment_id ? { razorpay_payment_id } : {})
                        })
                        .eq('id', existingOrder.id);

                    // 2. Deduct inventory stock if verify was bypassed
                    if (Array.isArray(existingOrder.items)) {
                        await deductInventory(existingOrder.items);
                    }

                    // 3. Sync to Shiprocket if not yet synced
                    if (!existingOrder.shiprocket_order_id && existingOrder.shipping_address) {
                        try {
                            const { data: profile } = await supabaseAdmin
                                .from('profiles')
                                .select('*')
                                .eq('id', existingOrder.user_id)
                                .maybeSingle();

                            let discountAmount = 0;
                            try {
                                const addr = typeof existingOrder.shipping_address === 'string'
                                    ? JSON.parse(existingOrder.shipping_address)
                                    : existingOrder.shipping_address;
                                discountAmount = addr?.order_discounts?.discount_amount || 0;
                            } catch { }

                            const shiprocketResponse = await createShiprocketOrder(
                                existingOrder.id,
                                profile,
                                existingOrder.shipping_address,
                                existingOrder.items || [],
                                existingOrder.amount,
                                0,
                                'Prepaid',
                                discountAmount
                            );

                            if (shiprocketResponse?.order_id) {
                                await supabaseAdmin
                                    .from('orders')
                                    .update({
                                        shiprocket_order_id: String(shiprocketResponse.order_id),
                                        shiprocket_shipment_id: String(shiprocketResponse.shipment_id)
                                    })
                                    .eq('id', existingOrder.id);
                            }
                        } catch (shipErr) {
                            console.error('[Razorpay Webhook] Shiprocket fallback sync error:', shipErr);
                        }
                    }
                }
            }
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('[Razorpay Webhook] Uncaught error:', error);
        return NextResponse.json({ error: 'Webhook Error' }, { status: 500 });
    }
}
