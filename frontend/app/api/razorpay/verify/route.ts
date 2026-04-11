import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createShiprocketOrder } from '@/lib/shiprocket';

export async function POST(request: NextRequest) {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            amount,
            currency,
            items,
            shipping_address,
            shipping_charges
        } = await request.json();

        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        if (!keySecret) {
            return NextResponse.json({ error: 'Razorpay secret not configured' }, { status: 500 });
        }

        // Verify Signature
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', keySecret)
            .update(body.toString())
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
        }

        // Get User
        const cookieStore = await cookies();
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    get(name: string) {
                        return cookieStore.get(name)?.value
                    },
                    set(name: string, value: string, options: CookieOptions) {
                        cookieStore.set({ name, value, ...options })
                    },
                    remove(name: string, options: CookieOptions) {
                        cookieStore.set({ name, value: '', ...options })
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
                    status: 'paid',
                    razorpay_order_id: razorpay_order_id,
                    razorpay_payment_id: razorpay_payment_id,
                    items: items,
                    shipping_address: shipping_address
                },
            ])
            .select()
            .single();

        if (error) {
            console.error('Error saving order:', error);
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

            await createShiprocketOrder(
              data.id,
              profile,
              shipping_address,
              items,
              amount,
              shipping_charges
            );
        } catch (shiprocketError) {
            console.error("Shiprocket integration failed, but order was saved:", shiprocketError);
            // We don't fail the checkout if Shiprocket fails, just log it. Admin can sync later if needed.
        }

        return NextResponse.json({ success: true, order: data });

    } catch (error: any) {
        console.error('Error verifying payment:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
