import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    // 🔹 NEXT.JS 15 FIX: Await cookies
    const cookieStore = await cookies()
    
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    // 1. Initialize Supabase SSR Client 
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
    )

    // 2. Trigger Supabase OTP 
    const { error } = await supabase.auth.signInWithOtp({
      email: email,
      options: {
        // Ensures new users are created automatically
        shouldCreateUser: true, 
      },
    })

    if (error) {
      console.error("Supabase OTP Error:", error.message)
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      { message: "OTP sent successfully" }, 
      { status: 200 }
    )

  } catch (err: any) {
    console.error("Request OTP Crash:", err.message)
    return NextResponse.json(
      { error: "Internal Server Error" }, 
      { status: 500 }
    )
  }
}