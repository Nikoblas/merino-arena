"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { useDemoDb } from "@/lib/demo-store";

export default function OrgLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ org: string }>();
  const db = useDemoDb();
  const router = useRouter();
  const org = db.organizations.find((o) => o.slug === params.org);
  const member =
    org &&
    db.session_user_id &&
    db.memberships.some(
      (m) =>
        m.organization_id === org.id && m.user_id === db.session_user_id,
    );

  useEffect(() => {
    if (!db.session_user_id) router.replace("/login");
    else if (!org || !member) router.replace("/app");
  }, [db.session_user_id, org, member, router]);

  if (!org || !member) return null;

  return <AppShell orgSlug={params.org}>{children}</AppShell>;
}
