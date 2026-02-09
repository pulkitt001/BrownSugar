"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace("/profile");
      } else {
        router.replace("/");
      }
    });
  }, [router]);

  return (
    <div className="h-screen flex items-center justify-center text-xs uppercase tracking-widest">
      Verifying your login…
    </div>
  );
}
