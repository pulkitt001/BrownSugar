if (process.env.NODE_ENV !== 'production') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_SUPABASE_URL: 'https://jweurbexkqithdczftuz.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg',
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'jweurbexkqithdczftuz.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
