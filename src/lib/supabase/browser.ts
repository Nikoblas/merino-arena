"use client";

import { createBrowserClient } from "@supabase/ssr";
import { hasSupabaseEnv } from "./client";

let client: ReturnType<typeof createBrowserClient> | null = null;

export function getSupabaseBrowser() {
  if (!hasSupabaseEnv()) return null;
  if (!client) {
    client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  return client;
}

export { hasSupabaseEnv };
