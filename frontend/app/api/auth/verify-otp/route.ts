import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    // 🔹 FIX: In Next.js 15, cookies() MUST be awaited
    const cookieStore = await cookies() 
    
    const { email, token } = await request.json()

    if (!email || !token) {
      return NextResponse.json({ error: "Missing email or code" }, { status: 400 });
    }

    // 1. Initialize Supabase SSR Client
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          // 🔹 FIX: Simplified getters/setters for Next.js 15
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
    )

    // 2. Verify OTP
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email'
    })

    if (error) {
      console.error("Supabase Error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // 3. Return success
    return NextResponse.json({ 
      success: true, 
      user: data.user,
      session: data.session 
    }, { status: 200 });

  } catch (err: any) {
    console.error("CRASH DETAILS:", err.message); 
    return NextResponse.json({ error: `Server error: ${err.message}` }, { status: 500 });
  }
}