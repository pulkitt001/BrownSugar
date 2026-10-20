export type CancellationOrigin = 'customer' | 'admin' | 'unknown';

export interface OrderCancellationDetails {
  cancelledBy: CancellationOrigin;
  label: string;
  badgeColor: string;
  cancelledAt?: string | null;
  reason?: string | null;
}

export interface OrderPlacementDetails {
  isPlaced: boolean;
  type: 'PREPAID' | 'COD' | 'ABANDONED' | 'CONFIRMED' | 'PENDING';
  label: string;
  badgeColor: string;
  sublabel?: string;
}

/**
 * Determines whether an order was fully placed or is an abandoned/unplaced payment gateway attempt.
 */
export function getOrderPlacementDetails(order: {
  status?: string;
  razorpay_payment_id?: string | null;
  razorpay_order_id?: string | null;
}): OrderPlacementDetails {
  const status = order.status || 'pending';
  const isPaid = status === 'paid' || Boolean(order.razorpay_payment_id && order.razorpay_payment_id.startsWith('pay_'));
  const isCod = order.razorpay_payment_id === 'COD' || order.razorpay_order_id?.startsWith('COD_');
  const isFulfilled = ['processing', 'shipped', 'delivered'].includes(status);

  // Confirmed online prepaid order
  if (isPaid) {
    return {
      isPlaced: true,
      type: 'PREPAID',
      label: 'Prepaid (Paid)',
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    };
  }

  // Confirmed Cash on Delivery order
  if (isCod) {
    return {
      isPlaced: true,
      type: 'COD',
      label: 'Cash on Delivery',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }

  // Order actively in fulfillment
  if (isFulfilled) {
    return {
      isPlaced: true,
      type: 'CONFIRMED',
      label: status.toUpperCase(),
      badgeColor: 'bg-blue-50 text-blue-800 border-blue-200',
    };
  }

  // Abandoned payment gateway attempt (opened Razorpay modal but never completed payment and never placed COD)
  if (!order.razorpay_payment_id && order.razorpay_order_id?.startsWith('order_')) {
    return {
      isPlaced: false,
      type: 'ABANDONED',
      label: 'Incomplete / Not Placed',
      sublabel: 'Payment gateway opened but payment was not completed',
      badgeColor: 'bg-orange-50 text-orange-800 border-orange-200',
    };
  }

  return {
    isPlaced: status !== 'pending',
    type: 'PENDING',
    label: 'Pending Confirmation',
    badgeColor: 'bg-gray-100 text-gray-700 border-gray-200',
  };
}

/**
 * Checks cancellation origin (Customer vs Admin) from order metadata.
 */
export function getOrderCancellationDetails(order: {
  status?: string;
  shipping_address?: any;
  cancelled_by?: string | null;
  cancellation_reason?: string | null;
}): OrderCancellationDetails | null {
  if (order.status !== 'cancelled') return null;

  let address: any = {};
  try {
    address = typeof order.shipping_address === 'string'
      ? JSON.parse(order.shipping_address)
      : (order.shipping_address || {});
  } catch {
    address = {};
  }

  const cancellation = address?.cancellation;
  const origin = (order.cancelled_by || cancellation?.cancelled_by || '').toLowerCase();

  if (origin === 'customer' || origin === 'user') {
    return {
      cancelledBy: 'customer',
      label: 'Cancelled by Customer',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      cancelledAt: cancellation?.cancelled_at || null,
      reason: cancellation?.reason || order.cancellation_reason || 'Customer cancelled order before shipping',
    };
  }

  if (origin === 'admin' || origin === 'brownsugar') {
    return {
      cancelledBy: 'admin',
      label: 'Cancelled by Admin',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      cancelledAt: cancellation?.cancelled_at || null,
      reason: cancellation?.reason || order.cancellation_reason || 'Cancelled by Brownsugar Admin',
    };
  }

  // Fallback for legacy cancelled orders
  return {
    cancelledBy: 'unknown',
    label: 'Cancelled',
    badgeColor: 'bg-red-100 text-red-800 border-red-200',
    cancelledAt: null,
    reason: null,
  };
}
