import Razorpay from 'razorpay';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { amount, currency, items, shipping_address, shipping_charges } = body;

        const options = {
            amount: amount * 100, // amount in smallest currency unit
            currency: currency || 'INR',
            receipt: 'receipt_' + Math.random().toString(36).substring(7),
        };

        const razorpayOrder = await razorpay.orders.create(options);

        // Pre-save order as PENIDNG in Supabase so it's not lost if verify drops
        try {
            const cookieStore = await cookies();
            const supabase = createServerClient(
                process.env.NEXT_PUBLIC_SUPABASE_URL!,
                process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
                {
                    cookies: {
                        getAll() { return cookieStore.getAll() },
                        setAll(cookiesToSet) {
                            try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } catch {}
                        },
                    },
                }
            );

            const { data: { user } } = await supabase.auth.getUser();

            if (user) {
                const { error: dbError } = await supabase.from('orders').insert([
                    {
                        user_id: user.id,
                        amount: amount,
                        currency: currency || 'INR',
                        status: 'pending', // IMPORTANT: pending locally
                        items: items || [],
                        shipping_address: shipping_address || null,
                        razorpay_order_id: razorpayOrder.id,
                    }
                ]);
                if (dbError) {
                   console.error("Non-fatal Supabase Pre-Save Error:", dbError);
                }
            }
        } catch (dbErr) {
            console.error("Failed to pre-save pending order:", dbErr);
            // We don't fail here. We return razorpayOrder so user can pay. 
            // The verify step will perform an UPSERT if this failed.
        }

        return NextResponse.json(razorpayOrder);
    } catch (error: any) {
        console.error('Error creating Razorpay order:', error);
        return NextResponse.json(
            { error: 'Error creating order: ' + error.message },
            { status: 500 }
        );
    }
}
