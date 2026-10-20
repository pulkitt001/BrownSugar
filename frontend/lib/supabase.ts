if (typeof process !== 'undefined' && process.env && process.env.NODE_ENV !== 'production') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

import { createBrowserClient } from '@supabase/ssr';
import { createClient as createSupabaseJsClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jweurbexkqithdczftuz.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg';

if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  console.warn('NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY were not loaded from environment; using local fallback values.');
}

/**
 * Resilient fetch wrapper for Node.js / Next.js backend requests to Supabase:
 * 1. Sets 'Connection: close' to avoid dead keep-alive sockets poisoned by Cloudflare / corporate proxy resets.
 * 2. Implements retry with exponential backoff on transient socket resets (ECONNRESET, ETIMEDOUT, fetch failed).
 * 3. Enforces an 8-second timeout per attempt to eliminate 19s+ hangs.
 */
export async function resilientFetch(url: any, options: any = {}): Promise<Response> {
  let lastError: any;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      // Clone headers and disable connection keep-alive to prevent poisoned idle connections
      const headers = new Headers(options.headers || {});
      headers.set('Connection', 'close');

      const res = await fetch(url, {
        ...options,
        headers,
        signal: options.signal || controller.signal,
      });

      clearTimeout(timeoutId);
      return res;
    } catch (err: any) {
      lastError = err;
      if (attempt < 3) {
        // Brief backoff before retry (200ms, 400ms)
        await new Promise((r) => setTimeout(r, 200 * attempt));
      }
    }
  }
  throw lastError;
}

/**
 * Creates an authenticated Supabase client using the Service Role Key with resilient network transport.
 */
export function createAdminClient(): SupabaseClient {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || supabaseAnonKey;
  return createSupabaseJsClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: resilientFetch,
    },
  });
}

export function createSupabaseClient() {
  if (typeof window === 'undefined') {
    return createSupabaseJsClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        fetch: resilientFetch,
      },
    });
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

export const supabase = createSupabaseClient();