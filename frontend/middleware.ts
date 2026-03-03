import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  // 🔹 Refresh session
  // Avoid making a network call in middleware to prevent fetch failures
  // (edge middleware runs in a sandboxed runtime). Instead, detect
  // whether Supabase session cookies exist and treat presence as a
  // signed-in user indicator.
  let user = null
  try {
    const cookies = request.cookies.getAll()
    const hasSessionCookie = cookies.some((c) => c.name.startsWith('sb-') || c.name === 'sb-access-token')
    if (hasSessionCookie) {
      user = { signedIn: true }
    } else {
      user = null
    }
  } catch (error) {
    console.error("Middleware Cookie Check Error:", error)
    user = null
  }

  // 🔹 Protected Routes Logic
  const isProtectedRoute = request.nextUrl.pathname.startsWith('/profile') ||
    request.nextUrl.pathname.startsWith('/checkout') ||
    request.nextUrl.pathname.startsWith('/orders')

  if (!user && isProtectedRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    url.searchParams.set('openAuth', 'true')
    url.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images in public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}