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

    // Group and aggregate items by SKU to prevent "SKU cannot be repeated" error from Shiprocket
    const aggregatedItemsMap: { [sku: string]: any } = {};

    items.forEach(item => {
      const sku = (item.id || 'SKU-UNKNOWN').toString().substring(0, 50);
      const quantity = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      const name = item.name ? item.name.substring(0, 100) : 'Item';

      if (aggregatedItemsMap[sku]) {
        aggregatedItemsMap[sku].units += quantity;
      } else {
        aggregatedItemsMap[sku] = {
          name: name,
          sku: sku,
          units: quantity,
          selling_price: price,
          discount: 0,
          tax: 0,
          hsn: ''
        };
      }
    });

    const orderItems = Object.values(aggregatedItemsMap);

    // Shiprocket strictly requires sub_total = sum of (selling_price * units)
    const calculatedSubTotal = orderItems.reduce((sum: any, item: any) => sum + (item.selling_price * item.units), 0);

    // Split name properly or provide defaults
    let fullName = userProfile?.full_name || '';
    if (!fullName || fullName === 'Google User') {
      fullName = shippingAddress?.name || 'Guest User';
    }
    const nameParts = fullName.split(' ');
    const firstName = nameParts[0] || 'Guest';
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : firstName;

    // Clean and normalize phone number
    const rawPhone = shippingAddress?.phone || userProfile?.mobile_number || '9999999999';
    let cleanPhone = rawPhone.toString().replace(/\D/g, '');
    if (cleanPhone.length === 12 && cleanPhone.startsWith('91')) {
      cleanPhone = cleanPhone.substring(2);
    }
    const billing_phone = cleanPhone.length === 10 ? cleanPhone : '9999999999';

    // Calculate total discount to ensure Shiprocket COD collection equals totalAmount
    // Total order value in Shiprocket = sub_total + shipping_charges - total_discount
    const effectiveDiscount = Math.max(0, Math.round(calculatedSubTotal + shippingCharges - totalAmount));

    const payload = {
      order_id: dbOrderId.toString(),
      order_date: format(new Date(), 'yyyy-MM-dd HH:mm'),
      // pickup_location removed to default to primary
      billing_customer_name: firstName || 'Customer',
      billing_last_name: lastName || 'Name',
      billing_address: shippingAddress?.line1?.substring(0, 150) || 'Complete Address Not Provided',
      billing_address_2: shippingAddress?.line2?.substring(0, 150) || '',
      billing_city: shippingAddress?.city || 'Delhi',
      billing_pincode: shippingAddress?.postal_code?.toString().replace(/\D/g, '') || '110001',
      billing_state: shippingAddress?.state || 'Delhi',
      billing_country: shippingAddress?.country || 'India',
      billing_email: userProfile?.email || 'customer@brownsugarcosmetics.com',
      billing_phone: billing_phone,
      shipping_is_billing: true,
      order_items: orderItems,
      payment_method: paymentMethod,
      shipping_charges: shippingCharges,
      giftwrap_charges: 0,
      transaction_charges: 0,
      total_discount: effectiveDiscount,
      sub_total: calculatedSubTotal, // Use calculated subtotal, NOT totalAmount which includes shipping
      length: 10,
      breadth: 10,
      height: 10,
      weight: 0.5 // Default half kg
    };

    const response = await fetch('https://apiv2.shiprocket.in/v1/external/orders/create/adhoc', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("❌ Shiprocket Create Order API Error:", JSON.stringify(errorData, null, 2));
      throw new Error(`Shiprocket create order failed: ${errorData.message || JSON.stringify(errorData)}`);
    }

    const responseData = await response.json();
    console.log("✅ Shiprocket Order Created Successfully:", responseData);
    return responseData;
  } catch (error) {
    console.error("🚨 Error in createShiprocketOrder:", error);
    throw error;
  }
}

/**
 * Retrieve tracking details for a shipment from Shiprocket API
 */
export async function trackShipment(shipmentId: string) {
  try {
    const token = await getShiprocketToken();
    const response = await fetch(`https://apiv2.shiprocket.in/v1/external/courier/track/shipment/${shipmentId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      next: { revalidate: 60 } // Cache for 60 seconds
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.warn("⚠️ Shiprocket tracking lookup error (non-fatal):", error);
    return null;
  }
}

