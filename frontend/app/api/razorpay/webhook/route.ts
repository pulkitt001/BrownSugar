import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

// Webhooks use service role to bypass RLS since the browser/user isn't making the request.
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: NextRequest) {
    try {
        const bodyText = await req.text();
        const signature = req.headers.get('x-razorpay-signature');
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

        // If Webhook secret isn't configured, silently accept to not retry loop
        if (!webhookSecret) {
            console.warn('[Razorpay Webhook] Webhook secret not configured. Ignoring request. Please configure RAZORPAY_WEBHOOK_SECRET in your environment.');
            return NextResponse.json({ success: true, message: 'Unconfigured secret' });
        }

        if (!signature) {
             return NextResponse.json({ error: 'Missing Signature' }, { status: 400 });
        }

        // Validate signature
        const expectedSignature = crypto
            .createHmac('sha256', webhookSecret)
            .update(bodyText)
            .digest('hex');

        if (expectedSignature !== signature) {
            console.error('[Razorpay Webhook] Invalid signature!');
            return NextResponse.json({ error: 'Invalid Signature' }, { status: 400 });
        }

        const event = JSON.parse(bodyText);

        // Only handle specific events
        if (event.event === 'order.paid' || event.event === 'payment.captured') {
            let razorpay_order_id, razorpay_payment_id;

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
                 
                 // Update the pending order asynchronously
                 const { error } = await supabaseAdmin
                    .from('orders')
                    .update({
                        status: 'paid',
                        ...(razorpay_payment_id ? { razorpay_payment_id } : {})
                    })
                    .eq('razorpay_order_id', razorpay_order_id)
                    .eq('status', 'pending'); // Ensure we don't accidentally override things if already marked shipped etc.
                 
                 if (error) {
                     console.error(`[Razorpay Webhook] Failed to update pending order ${razorpay_order_id}:`, error);
                 } else {
                     console.log(`[Razorpay Webhook] Successfully guaranteed order ${razorpay_order_id} as paid!`);
                 }
            }
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('[Razorpay Webhook] Uncaught error:', error);
        return NextResponse.json({ error: 'Webhook Error' }, { status: 500 });
    }
}
