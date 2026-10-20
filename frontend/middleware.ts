import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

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

  // 🔹 Admin Routes Protection: Instant 404 rewrite for unauthenticated requests
  if (request.nextUrl.pathname.startsWith('/admin') && !user) {
    const notFoundUrl = new URL('/not-found', request.url)
    return NextResponse.rewrite(notFoundUrl, { status: 404 })
  }

  // 🔹 Protected Routes Logic
  const isProtectedRoute = request.nextUrl.pathname.startsWith('/profile') ||
    request.nextUrl.pathname.startsWith('/checkout') ||
    request.nextUrl.pathname.startsWith('/orders')

  if (!user && isProtectedRoute) {
    const url = request.nextUrl.clone()
    // Keep checkout guests on cart so closing auth does not dump them on home
    if (request.nextUrl.pathname.startsWith('/checkout')) {
      url.pathname = '/cart'
      url.searchParams.set('openAuth', 'true')
      url.searchParams.set('next', '/checkout')
      url.searchParams.set('authReason', 'checkout')
    } else {
      url.pathname = '/'
      url.searchParams.set('openAuth', 'true')
      url.searchParams.set('next', request.nextUrl.pathname)
    }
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