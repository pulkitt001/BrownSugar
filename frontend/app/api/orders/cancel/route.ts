import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import Razorpay from 'razorpay';
import { getAdminSupabase, restoreInventory } from '@/lib/order-validator';
import { cancelShiprocketOrder } from '@/lib/shiprocket';

export async function POST(request: NextRequest) {
  try {
    const { orderId } = await request.json();

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }

    // 1. Authenticate user
    const cookieStore = await cookies();
    const userClient = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll() {},
        },
      }
    );

    const { data: { user } } = await userClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }

    const adminSupabase = getAdminSupabase();

    // 2. Fetch Order
    const { data: order, error: orderError } = await adminSupabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // 3. Verify Ownership
    if (order.user_id !== user.id) {
      return NextResponse.json({ error: 'You are not authorized to cancel this order.' }, { status: 403 });
    }

    // 4. Validate Cancellation Status
    const nonCancellableStatuses = ['shipped', 'out_for_delivery', 'delivered'];
    if (nonCancellableStatuses.includes(String(order.status).toLowerCase())) {
      return NextResponse.json({
        error: 'This order has already been dispatched and cannot be cancelled online. Please contact support or request an exchange once delivered.'
      }, { status: 400 });
    }

    if (order.status === 'cancelled') {
      return NextResponse.json({ error: 'This order has already been cancelled.' }, { status: 400 });
    }

    // 5. Automatic Refund for Prepaid Orders
    if (order.status === 'paid' && order.razorpay_payment_id && order.razorpay_payment_id !== 'COD') {
      try {
        const razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
          key_secret: process.env.RAZORPAY_KEY_SECRET!,
        });

        await razorpay.payments.refund(order.razorpay_payment_id, {
          amount: Math.round(Number(order.amount) * 100),
          notes: {
            reason: 'Customer cancelled order before shipping',
            order_id: String(order.id),
          },
        });
        console.log(`[Cancel Order] Initiated Razorpay refund for payment ${order.razorpay_payment_id}`);
      } catch (refundError: any) {
        console.error('[Cancel Order] Non-fatal Razorpay refund error:', refundError?.message || refundError);
      }
    }

    // 5b. Cancel in Shiprocket if shipment/order was already created
    if (order.shiprocket_order_id) {
      try {
        await cancelShiprocketOrder(String(order.shiprocket_order_id));
        console.log(`[Cancel Order] Cancelled Shiprocket order ${order.shiprocket_order_id}`);
      } catch (shiprocketCancelErr) {
        console.error('[Cancel Order] Non-fatal Shiprocket cancel error:', shiprocketCancelErr);
      }
    }

    // 6. Update Status to 'cancelled' and record customer cancellation
    let currentAddress: any = {};
    try {
      currentAddress = typeof order.shipping_address === 'string'
        ? JSON.parse(order.shipping_address)
        : (order.shipping_address || {});
    } catch {
      currentAddress = order.shipping_address || {};
    }

    const updatedShippingAddress = {
      ...currentAddress,
      cancellation: {
        cancelled_by: 'customer',
        cancelled_at: new Date().toISOString(),
        reason: 'Customer cancelled order before shipping',
      },
    };

    const { error: updateError } = await adminSupabase
      .from('orders')
      .update({
        status: 'cancelled',
        shipping_address: updatedShippingAddress,
      })
      .eq('id', order.id);

    if (updateError) {
      console.error('[Cancel Order] DB update error:', updateError);
      return NextResponse.json({ error: 'Failed to update order status' }, { status: 500 });
    }

    // 7. Restore Inventory Stock
    if (Array.isArray(order.items)) {
      await restoreInventory(order.items);
    }

    return NextResponse.json({
      success: true,
      message: 'Order cancelled successfully. Any prepaid amount will be refunded to your source account within 5-7 business days.',
    });

  } catch (err: any) {
    console.error('[Cancel Order] Exception:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
