import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { checkFirstOrderEligibility, getAdminSupabase } from '@/lib/order-validator';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = (searchParams.get('code') || '').trim().toUpperCase();

  if (!code) {
    return NextResponse.json({ eligible: false, message: 'Coupon code is required.' }, { status: 400 });
  }

  try {
    const adminSupabase = getAdminSupabase();
    const { data: discount, error } = await adminSupabase
      .from('discounts')
      .select('id, coupon_code, is_active, first_order_only')
      .eq('is_active', true)
      .ilike('coupon_code', code)
      .maybeSingle();

    if (error || !discount) {
      return NextResponse.json(
        { eligible: false, message: `Coupon code "${code}" is invalid or expired.` },
        { status: 404 }
      );
    }

    if (!discount.first_order_only) {
      return NextResponse.json({ eligible: true });
    }

    // Identify logged-in user via session cookie
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll() {
            // Read-only route
          },
        },
      }
    );

    const { data: { user } } = await supabase.auth.getUser();
    const result = await checkFirstOrderEligibility(user?.id);

    if (!result.eligible) {
      return NextResponse.json({
        eligible: false,
        message: result.reason || `Coupon "${code}" is valid only for your first order.`,
      });
    }

    return NextResponse.json({ eligible: true });
  } catch (err: any) {
    console.error('[discounts/check-eligibility] error:', err);
    return NextResponse.json(
      { eligible: false, message: 'Unable to check coupon eligibility right now.' },
      { status: 500 }
    );
  }
}

