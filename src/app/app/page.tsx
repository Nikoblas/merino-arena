"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import { getSupabaseBrowser, hasSupabaseEnv } from "@/lib/supabase/browser";

type Org = { id: string; name: string; slug: string };

export default function AppIndexPage() {
  const router = useRouter();
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!hasSupabaseEnv()) {
      setError("Configura Supabase en las variables de entorno.");
      setLoading(false);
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
      const userId = sessionData.session.user.id;
      const platformAdmin = isPlatformAdminEmail(
        sessionData.session.user.email,
      );

      if (platformAdmin) {
        const { data: organizations, error: orgErr } = await sb
          .from("organizations")
          .select("id,name,slug")
          .order("name");
        if (orgErr) {
          setError(orgErr.message);
          setLoading(false);
          return;
        }
        setOrgs((organizations || []) as Org[]);
        setLoading(false);
        return;
      }

      const { data: memberships, error: memErr } = await sb
        .from("memberships")
        .select("organization_id")
        .eq("user_id", userId);
      if (memErr) {
        setError(memErr.message);
        setLoading(false);
        return;
      }
      const ids = (memberships || []).map(
        (m: { organization_id: string }) => m.organization_id,
      );
      if (ids.length === 0) {
        setOrgs([]);
        setLoading(false);
        return;
      }
      const { data: organizations, error: orgErr } = await sb
        .from("organizations")
        .select("id,name,slug")
        .in("id", ids);
      if (orgErr) {
        setError(orgErr.message);
        setLoading(false);
        return;
      }
      setOrgs((organizations || []) as Org[]);
      setLoading(false);
    })();
  }, [router]);

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center px-5 py-16 text-muted">
        Cargando…
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-16">
      <BrandMark size="md" />
      <h1 className="font-display mt-10 text-3xl tracking-wide">
        Tus organizaciones
      </h1>
      {error ? <p className="mt-4 text-live">{error}</p> : null}
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {orgs.map((org) => (
          <li key={org.id}>
            <Link
              href={`/app/${org.slug}/shows`}
              className="table-row block py-5 text-lg hover:text-turf"
            >
              {org.name}
            </Link>
          </li>
        ))}
      </ul>
      {orgs.length === 0 ? (
        <p className="mt-6 text-muted">
          No tienes acceso a ninguna organización. Pide al administrador que te
          dé de alta.
        </p>
      ) : null}
    </main>
  );
}
