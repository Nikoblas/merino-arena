"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import { getSupabaseBrowser, hasSupabaseEnv } from "@/lib/supabase/browser";

export default function OrgLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ org: string }>();
  const router = useRouter();
  const [orgName, setOrgName] = useState<string>("");
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!hasSupabaseEnv()) {
      router.replace("/login");
      return;
    }
    const sb = getSupabaseBrowser();
    if (!sb) return;

    (async () => {
      const { data: sessionData } = await sb.auth.getSession();
      if (!sessionData.session) {
        router.replace("/login");
        return;
      }
      const email = sessionData.session.user.email;
      const platformAdmin = isPlatformAdminEmail(email);
      setIsPlatformAdmin(platformAdmin);

      const { data: org } = await sb
        .from("organizations")
        .select("id, name, slug")
        .eq("slug", params.org)
        .maybeSingle();
      if (!org) {
        router.replace("/app");
        return;
      }
      if (!platformAdmin) {
        const { data: membership } = await sb
          .from("memberships")
          .select("id")
          .eq("organization_id", org.id)
          .eq("user_id", sessionData.session.user.id)
          .maybeSingle();
        if (!membership) {
          router.replace("/app");
          return;
        }
      }
      setOrgName(org.name);
      setOk(true);
    })();
  }, [params.org, router]);

  if (!ok) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted">
        Cargando…
      </div>
    );
  }

  return (
    <AppShell
      orgSlug={params.org}
      orgName={orgName}
      isPlatformAdmin={isPlatformAdmin}
    >
      {children}
    </AppShell>
  );
}
