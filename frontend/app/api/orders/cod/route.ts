import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createShiprocketOrder } from '@/lib/shiprocket';

export async function POST(request: NextRequest) {
    try {
        const {
            amount,
            currency,
            items,
            shipping_address,
            shipping_charges
        } = await request.json();

        // Get User
        const cookieStore = await cookies();
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll()
                    },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            )
                        } catch {
                            // Ignored 
                        }
                    },
                },
            }
        );

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'User must be logged in to save order' }, { status: 401 });
        }

        // Save Order
        const { data, error } = await supabase
            .from('orders')
            .insert([
                {
                    user_id: user.id,
                    amount: amount,
                    currency: currency,
                    status: 'pending',
                    razorpay_order_id: `COD_ORDER_${Date.now()}`,
                    razorpay_payment_id: 'COD',
                    items: items,
                    shipping_address: shipping_address
                },
            ])
            .select()
            .single();

        if (error) {
            console.error('Error saving COD order:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Try Shiprocket Sync
        try {
            // Fetch User Profile for Shiprocket Details
            const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            const shiprocketResponse = await createShiprocketOrder(
                data.id,
                profile,
                shipping_address,
                items,
                amount,
                shipping_charges,
                'COD'
            );

            // If Shiprocket succeeded, save the IDs to Supabase
            if (shiprocketResponse && shiprocketResponse.order_id) {
                await supabase
                    .from('orders')
                    .update({
                        shiprocket_order_id: String(shiprocketResponse.order_id),
                        shiprocket_shipment_id: String(shiprocketResponse.shipment_id)
                    })
                    .eq('id', data.id);
            }
        } catch (shiprocketError) {
            console.error("Shiprocket integration failed, but order was saved. Error:", shiprocketError);
        }

        return NextResponse.json({ success: true, order: data });

    } catch (error: any) {
        console.error('Error processing COD order:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
