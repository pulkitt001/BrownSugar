import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const adminUser = await verifyAdminRequest(request);
    if (!adminUser) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin privileges required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { orderId, updates } = body;

    if (!orderId || !updates || typeof updates !== 'object') {
      return NextResponse.json(
        { error: 'Invalid parameters: orderId and updates are required' },
        { status: 400 }
      );
    }

    // Whitelist allowed fields to prevent arbitrary column injection
    const allowedKeys = [
      'status',
      'delivered_at',
      'shiprocket_order_id',
      'shiprocket_shipment_id',
      'tracking_number',
      'courier',
      'notes',
      'exchange_status',
    ];

    const sanitizedUpdates: Record<string, any> = {};
    for (const key of Object.keys(updates)) {
      if (allowedKeys.includes(key)) {
        sanitizedUpdates[key] = updates[key];
      }
    }

    if (Object.keys(sanitizedUpdates).length === 0) {
      return NextResponse.json(
        { error: 'No valid update fields provided' },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();

    // If marking as delivered, record delivered_at timestamp
    if (sanitizedUpdates.status === 'delivered' && !sanitizedUpdates.delivered_at) {
      sanitizedUpdates.delivered_at = new Date().toISOString();
    }

    // If marking as cancelled, record admin cancellation metadata in shipping_address
    if (sanitizedUpdates.status === 'cancelled') {
      const { data: currentOrder } = await adminSupabase
        .from('orders')
        .select('shipping_address')
        .eq('id', orderId)
        .single();

      let currentAddr: any = {};
      try {
        currentAddr = typeof currentOrder?.shipping_address === 'string'
          ? JSON.parse(currentOrder.shipping_address)
          : (currentOrder?.shipping_address || {});
      } catch {
        currentAddr = currentOrder?.shipping_address || {};
      }

      sanitizedUpdates.shipping_address = {
        ...currentAddr,
        cancellation: {
          cancelled_by: 'admin',
          cancelled_at: new Date().toISOString(),
          reason: updates.cancellation_reason || 'Cancelled by Brownsugar Admin',
        },
      };
    }

    const { data, error } = await adminSupabase
      .from('orders')
      .update(sanitizedUpdates)
      .eq('id', orderId)
      .select()
      .single();

    if (error) {
      console.error('[Admin Order Status API] DB Error:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to update order status' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      order: data,
    });
  } catch (err: any) {
    console.error('[Admin Order Status API] Unexpected Error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
