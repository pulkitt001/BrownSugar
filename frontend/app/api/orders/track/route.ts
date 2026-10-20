import { NextRequest, NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/order-validator';
import { trackShipment } from '@/lib/shiprocket';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderIdRaw = body?.orderId;
    const phoneRaw = body?.phone;

    if (!orderIdRaw || typeof orderIdRaw !== 'string' || !orderIdRaw.trim()) {
      return NextResponse.json(
        { success: false, message: 'Please enter a valid Order ID or Tracking Number.' },
        { status: 400 }
      );
    }

    const cleanId = orderIdRaw.trim();
    const supabase = getAdminSupabase();

    let query = supabase.from('orders').select('*');

    if (UUID_REGEX.test(cleanId)) {
      query = query.or(
        `id.eq.${cleanId},razorpay_order_id.eq.${cleanId},shiprocket_order_id.eq.${cleanId},shiprocket_shipment_id.eq.${cleanId}`
      );
    } else {
      query = query.or(
        `razorpay_order_id.eq.${cleanId},shiprocket_order_id.eq.${cleanId},shiprocket_shipment_id.eq.${cleanId}`
      );
    }

    const { data: orders, error: dbError } = await query.limit(1);

    if (dbError) {
      console.error('[Track Order API] DB Query Error:', dbError);
      return NextResponse.json(
        { success: false, message: 'Failed to look up order. Please try again.' },
        { status: 500 }
      );
    }

    if (!orders || orders.length === 0) {
      return NextResponse.json(
        { success: false, message: 'No order found matching this Order ID. Please check and try again.' },
        { status: 404 }
      );
    }

    const order = orders[0];

    // Optional phone number verification for guest privacy
    if (phoneRaw && typeof phoneRaw === 'string' && phoneRaw.trim()) {
      const cleanPhoneInput = phoneRaw.replace(/\D/g, '').slice(-10);
      const orderPhone = (order.shipping_address?.phone || '').toString().replace(/\D/g, '').slice(-10);
      if (cleanPhoneInput && orderPhone && cleanPhoneInput !== orderPhone) {
        return NextResponse.json(
          { success: false, message: 'The provided phone number does not match this order.' },
          { status: 400 }
        );
      }
    }

    // Attempt to query Shiprocket for live tracking data if shipment ID exists
    let liveTracking = null;
    if (order.shiprocket_shipment_id) {
      liveTracking = await trackShipment(order.shiprocket_shipment_id);
    }

    const trackingUrl = order.shiprocket_shipment_id
      ? `https://shiprocket.co/tracking/${order.shiprocket_shipment_id}`
      : order.shiprocket_order_id
      ? `https://shiprocket.co/tracking/${order.shiprocket_order_id}`
      : null;

    // Sanitize order details for safe public display
    const sanitizedOrder = {
      id: order.id,
      display_id: order.razorpay_order_id || `ORD-${order.id.slice(0, 8).toUpperCase()}`,
      status: order.status || 'processing',
      created_at: order.created_at,
      amount: order.amount,
      currency: order.currency || 'INR',
      payment_method: order.payment_method || (order.razorpay_payment_id ? 'Prepaid (Online)' : 'Cash on Delivery'),
      items: (order.items || []).map((item: any) => ({
        id: item.id || item.slug,
        name: item.name || 'Brownsugar Product',
        quantity: item.quantity || 1,
        price: item.price || 0,
        image: item.image || null,
      })),
      destination: {
        city: order.shipping_address?.city || null,
        state: order.shipping_address?.state || null,
        pincode: order.shipping_address?.postal_code || null,
      },
      shiprocket_order_id: order.shiprocket_order_id || null,
      shiprocket_shipment_id: order.shiprocket_shipment_id || null,
      tracking_url: trackingUrl,
      live_tracking: liveTracking,
    };

    return NextResponse.json({
      success: true,
      order: sanitizedOrder,
    });
  } catch (err: any) {
    console.error('[Track Order API] Unexpected Error:', err);
    return NextResponse.json(
      { success: false, message: 'An unexpected error occurred while tracking your order.' },
      { status: 500 }
    );
  }
}
