import { format } from 'date-fns';

export async function getShiprocketToken() {
  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;

  if (!email || !password) {
    throw new Error("Shiprocket credentials are not configured in environment variables.");
  }

  const response = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Shiprocket auth failed: ${errorData.message || response.statusText}`);
  }

  const data = await response.json();
  return data.token; // Bearer token
}

export async function createShiprocketOrder(
  dbOrderId: string,
  userProfile: any,
  shippingAddress: any,
  items: any[],
  totalAmount: number,
  shippingCharges: number = 0,
  paymentMethod: 'Prepaid' | 'COD' = 'Prepaid'
) {
  try {
    const token = await getShiprocketToken();

    // Map ordered items to Shiprocket format
    const orderItems = items.map(item => ({
      name: item.name,
      sku: item.id || 'SKU-UNKNOWN',
      units: item.quantity,
      selling_price: item.price,
      discount: 0,
      tax: 0,
      hsn: ''
    }));

    // Split name properly or provide defaults
    const fullName = userProfile?.full_name || 'Guest User';
    const nameParts = fullName.split(' ');
    const firstName = nameParts[0] || 'Guest';
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : firstName;

    const payload = {
      order_id: dbOrderId.toString(),
      order_date: format(new Date(), 'yyyy-MM-dd HH:mm'),
      pickup_location: "Primary", // Ensure this matches your Shiprocket pickup location name if you have one, or comment out. Most accounts default to primary.
      billing_customer_name: firstName,
      billing_last_name: lastName,
      billing_address: shippingAddress?.line1 || 'Address Line 1',
      billing_address_2: shippingAddress?.line2 || '',
      billing_city: shippingAddress?.city || 'City',
      billing_pincode: shippingAddress?.postal_code || '110001',
      billing_state: shippingAddress?.state || 'State',
      billing_country: shippingAddress?.country || 'India',
      billing_email: userProfile?.email || 'customer@example.com',
      billing_phone: userProfile?.mobile_number || '9999999999',
      shipping_is_billing: true,
      order_items: orderItems,
      payment_method: paymentMethod,
      shipping_charges: shippingCharges,
      giftwrap_charges: 0,
      transaction_charges: 0,
      total_discount: 0,
      sub_total: totalAmount,
      length: 10,
      breadth: 10,
      height: 10,
      weight: 0.5 // Default half kg
    };

    const response = await fetch('https://apiv2.shiprocket.in/v1/external/orders/create/ad-hoc', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Shiprocket Create Order Error Payload:", errorData);
      throw new Error(`Shiprocket create order failed: ${JSON.stringify(errorData)}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating Shiprocket order:", error);
    throw error;
  }
}
