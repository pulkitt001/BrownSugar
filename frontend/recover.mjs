const email = "amanpm108@gmail.com";
const password = "3@l51PPd7%spDqDUb37LZ5aIr%fUyVX$";

async function run() {
    console.log("Authenticating with Shiprocket...");
    const authRes = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    const authData = await authRes.json();
    const token = authData.token;

    console.log("Creating Shiprocket Order...");
    const payload = {
        order_id: "963f06af-8acf-458a-b2d2-1b8c3e18da8a", // using Supabase ID
        order_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
        billing_customer_name: "PRINCY",
        billing_last_name: "SHRIVASTAVA",
        billing_address: "T-5 5074, 7thfloor , Ace Golfshire,sector146 Noida",
        billing_city: "Noida",
        billing_pincode: "201310",
        billing_state: "Uttar Pradesh",
        billing_country: "India",
        billing_email: "graceawebsite@gmail.com",
        billing_phone: "9667898507",
        shipping_is_billing: true,
        order_items: [
            {
                name: "Brownsugar Vitamin C Citrus Surge Facial Kit",
                sku: "citrus-surge-vitamin-c",
                units: 1,
                selling_price: 314
            }
        ],
        payment_method: "Prepaid",
        sub_total: 354, // Total including shipping if any, but let's match what was charged
        length: 10,
        breadth: 10,
        height: 10,
        weight: 0.5
    };

    const orderRes = await fetch("https://apiv2.shiprocket.in/v1/external/orders/create/adhoc", {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });
    
    const orderData = await orderRes.json();
    console.log(JSON.stringify(orderData, null, 2));
}

run();
