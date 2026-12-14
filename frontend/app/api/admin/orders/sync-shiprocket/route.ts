import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createShiprocketOrder } from '@/lib/shiprocket';
import { verifyAdminRequest } from '@/lib/admin-auth';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: NextRequest) {
    try {
        const adminUser = await verifyAdminRequest(req);
        if (!adminUser) {
            return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
        }

        const { orderId } = await req.json();

        if (!orderId) {
            return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
        }

        // 1. Fetch order
        const { data: order, error: orderError } = await supabaseAdmin
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .single();

        if (orderError || !order) {
            return NextResponse.json({ error: 'Order not found: ' + (orderError?.message || '') }, { status: 404 });
        }

        // 2. Fetch user profile if user_id exists
        let profile = null;
        if (order.user_id) {
            const { data: p } = await supabaseAdmin
                .from('profiles')
                .select('*')
                .eq('id', order.user_id)
                .single();
            profile = p;
        }

        const items = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []);
        const address = typeof order.shipping_address === 'string' ? JSON.parse(order.shipping_address) : (order.shipping_address || {});
        const paymentMethod = order.razorpay_payment_id === 'COD' ? 'COD' : 'Prepaid';
        const discountAmount = address?.order_discounts?.discount_amount || 0;

        // 3. Create or retry order in Shiprocket
        const shiprocketResponse = await createShiprocketOrder(
            order.id,
            profile,
            address,
            items,
            order.amount,
            0,
            paymentMethod,
            discountAmount
        );

        if (!shiprocketResponse || !shiprocketResponse.order_id) {
            return NextResponse.json({
                error: 'Shiprocket responded without an order_id',
                details: shiprocketResponse
            }, { status: 500 });
        }

        // 4. Update the order in Supabase
        const { error: updateError } = await supabaseAdmin
            .from('orders')
            .update({
                shiprocket_order_id: String(shiprocketResponse.order_id),
                shiprocket_shipment_id: String(shiprocketResponse.shipment_id || '')
            })
            .eq('id', order.id);

        if (updateError) {
            console.error('Failed to update shiprocket IDs in database:', updateError);
        }

        return NextResponse.json({
            success: true,
            shiprocket_order_id: shiprocketResponse.order_id,
            shiprocket_shipment_id: shiprocketResponse.shipment_id
        });

    } catch (error: any) {
        console.error('Manual Shiprocket Sync Error:', error);
        return NextResponse.json({
            error: error.message || 'Failed to sync with Shiprocket'
        }, { status: 500 });
    }
}
