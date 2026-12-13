import { format } from 'date-fns';

let cachedToken: string | null = null;
let tokenExpiresAt: number = 0;
let cachedPickupLocation: string | null = null;

export async function getShiprocketToken(forceRefresh = false): Promise<string> {
  const now = Date.now();
  if (!forceRefresh && cachedToken && now < tokenExpiresAt) {
    return cachedToken;
  }

  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;

  if (!email || !password) {
    throw new Error("Shiprocket credentials are not configured in environment variables (SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD).");
  }

  const response = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(`Shiprocket auth failed: ${errorData.message || response.statusText}`);
  }

  const data = await response.json();
  cachedToken = data.token;
  // Shiprocket tokens last ~10 days. Cache for 7 days safely.
  tokenExpiresAt = now + 7 * 24 * 60 * 60 * 1000;
  return data.token;
}

export async function getPrimaryPickupLocation(token: string): Promise<string> {
  if (process.env.SHIPROCKET_PICKUP_LOCATION) {
    return process.env.SHIPROCKET_PICKUP_LOCATION;
  }

  if (cachedPickupLocation) {
    return cachedPickupLocation;
  }

  try {
    const res = await fetch('https://apiv2.shiprocket.in/v1/external/settings/company/pickup', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (res.ok) {
      const data = await res.json();
      const addressList = data?.data?.shipping_address || [];
      if (Array.isArray(addressList) && addressList.length > 0) {
        const primary = addressList.find((loc: any) => loc.is_primary_location === 1 || loc.is_primary === 1) || addressList[0];
        if (primary?.pickup_location) {
          const location = String(primary.pickup_location);
          cachedPickupLocation = location;
          return location;
        }
      }
    }
  } catch (err) {
    console.warn("Could not dynamically query Shiprocket pickup locations:", err);
  }

  return 'Primary';
}

export async function createShiprocketOrder(
  dbOrderId: string,
  userProfile: any,
  shippingAddress: any,
  items: any[],
  totalAmount: number,
  shippingCharges: number = 0,
  paymentMethod: 'Prepaid' | 'COD' = 'Prepaid',
  discountAmount: number = 0
) {
  try {
    let token = await getShiprocketToken();

    // Group and aggregate items by SKU to prevent "SKU cannot be repeated" error from Shiprocket
    const aggregatedItemsMap: { [sku: string]: any } = {};

    (items || []).forEach((item: any) => {
      const sku = (item.sku || item.productSlug || item.slug || item.id || 'SKU-ITEM').toString().substring(0, 50);
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const price = Math.max(0, Number(item.price) || 0);
      const name = (item.name || item.title || 'Product Item').toString().substring(0, 100);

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

    if (orderItems.length === 0) {
      throw new Error("Cannot create Shiprocket order with 0 items.");
    }

    // Shiprocket strictly requires sub_total = sum of (selling_price * units)
    const calculatedSubTotal = orderItems.reduce((sum: number, item: any) => sum + (item.selling_price * item.units), 0);

    // Split customer name properly or provide defaults
    let fullName = (userProfile?.full_name || shippingAddress?.name || shippingAddress?.full_name || '').trim();
    if (!fullName || fullName.toLowerCase() === 'google user') {
      fullName = 'Guest Customer';
    }
    const nameParts = fullName.split(/\s+/);
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'Customer';

    // Clean and normalize phone number (must be 10 digits)
    const rawPhone = shippingAddress?.phone || shippingAddress?.mobile_number || userProfile?.mobile_number || '';
    let cleanPhone = rawPhone.toString().replace(/\D/g, '');
    if (cleanPhone.length === 12 && cleanPhone.startsWith('91')) {
      cleanPhone = cleanPhone.substring(2);
    } else if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) {
      cleanPhone = cleanPhone.substring(1);
    }
    const billing_phone = cleanPhone.length === 10 ? cleanPhone : '9876543210';

    // Shiprocket requires billing_address to be at least 10 characters
    let addressLine1 = (shippingAddress?.line1 || shippingAddress?.address || '').trim();
    const addressLine2 = (shippingAddress?.line2 || '').trim();
    if (addressLine1.length < 10) {
      addressLine1 = `${addressLine1} ${addressLine2}`.trim();
      if (addressLine1.length < 10) {
        addressLine1 = `${addressLine1}, Near Landmark, Area`.trim();
      }
    }

    // Extract 6-digit pincode
    const rawPincode = (shippingAddress?.postal_code || shippingAddress?.pincode || '110001').toString().replace(/\D/g, '');
    const billing_pincode = rawPincode.length === 6 ? rawPincode : '110001';

    const pickupLocation = await getPrimaryPickupLocation(token);

    // Dynamic weight estimation based on unit count (minimum 0.5kg)
    const totalUnits = orderItems.reduce((sum: number, item: any) => sum + (Number(item.units) || 1), 0);
    const calculatedWeight = Math.max(0.5, Number((totalUnits * 0.35).toFixed(2)));

    // Total order value in Shiprocket = sub_total + shipping_charges - total_discount
    const computedDifferenceDiscount = Math.max(0, Math.round(calculatedSubTotal + Number(shippingCharges || 0) - totalAmount));
    const effectiveDiscount = Math.max(Number(discountAmount || 0), computedDifferenceDiscount);

    const payload = {
      order_id: dbOrderId.toString(),
      order_date: format(new Date(), 'yyyy-MM-dd HH:mm'),
      pickup_location: pickupLocation,
      billing_customer_name: firstName,
      billing_last_name: lastName,
      billing_address: addressLine1.substring(0, 150),
      billing_address_2: addressLine2.substring(0, 150),
      billing_city: shippingAddress?.city || 'Delhi',
      billing_pincode: billing_pincode,
      billing_state: shippingAddress?.state || 'Delhi',
      billing_country: shippingAddress?.country || 'India',
      billing_email: userProfile?.email || shippingAddress?.email || 'customer@brownsugarcosmetics.com',
      billing_phone: billing_phone,
      shipping_is_billing: true,
      order_items: orderItems,
      payment_method: paymentMethod,
      shipping_charges: Number(shippingCharges) || 0,
      giftwrap_charges: 0,
      transaction_charges: 0,
      total_discount: effectiveDiscount,
      sub_total: calculatedSubTotal,
      length: 10,
      breadth: 10,
      height: 10,
      weight: calculatedWeight
    };

    let response = await fetch('https://apiv2.shiprocket.in/v1/external/orders/create/adhoc', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    // If token expired (401), force refresh token and retry once
    if (response.status === 401) {
      console.warn("⚠️ Shiprocket token returned 401. Refreshing token and retrying...");
      token = await getShiprocketToken(true);
      response = await fetch('https://apiv2.shiprocket.in/v1/external/orders/create/adhoc', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: response.statusText }));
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
 * Cancels an order in Shiprocket so couriers do not pick up or deliver cancelled orders.
 */
export async function cancelShiprocketOrder(shiprocketOrderId: string) {
  try {
    if (!shiprocketOrderId || !String(shiprocketOrderId).trim()) return null;
    const token = await getShiprocketToken();
    const response = await fetch('https://apiv2.shiprocket.in/v1/external/orders/cancel', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        ids: [shiprocketOrderId]
      })
    });

    const data = await response.json().catch(() => null);
    console.log(`[Shiprocket Cancel] Order ${shiprocketOrderId} cancelled in Shiprocket:`, data);
    return data;
  } catch (error) {
    console.warn("⚠️ Shiprocket order cancellation failed (non-fatal):", error);
    return null;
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
