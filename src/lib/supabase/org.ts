"use client";

import { getSupabaseBrowser } from "./browser";

export async function getOrgBySlug(slug: string) {
  const sb = getSupabaseBrowser();
  if (!sb) return null;
  const { data } = await sb
    .from("organizations")
    .select("id,name,slug")
    .eq("slug", slug)
    .maybeSingle();
  return data as { id: string; name: string; slug: string } | null;
}
