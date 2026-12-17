"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandMark } from "@/components/BrandMark";
import { useDemoDb } from "@/lib/demo-store";

export default function AppIndexPage() {
  const db = useDemoDb();
  const router = useRouter();
  const userId = db.session_user_id;
  const memberships = db.memberships.filter((m) => m.user_id === userId);
  const orgs = memberships
    .map((m) => db.organizations.find((o) => o.id === m.organization_id))
    .filter(Boolean);

  useEffect(() => {
    if (!userId) router.replace("/login");
  }, [userId, router]);

  if (!userId) return null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-16">
      <BrandMark size="md" />
      <h1 className="font-display mt-10 text-3xl tracking-wide">Tus organizaciones</h1>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {orgs.map((org) =>
          org ? (
            <li key={org.id}>
              <Link
                href={`/app/${org.slug}/shows`}
                className="table-row block py-5 text-lg hover:text-turf"
              >
                {org.name}
              </Link>
            </li>
          ) : null,
        )}
      </ul>
      {orgs.length === 0 ? (
        <p className="mt-6 text-muted">
          No tienes organizaciones.{" "}
          <Link href="/signup" className="text-turf underline">
            Crea una
          </Link>
          .
        </p>
      ) : null}
    </main>
  );
}
