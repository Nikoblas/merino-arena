"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandMark } from "./BrandMark";
import { demoLogout, useDemoDb } from "@/lib/demo-store";

export function AppShell({
  orgSlug,
  children,
}: {
  orgSlug: string;
  children: React.ReactNode;
}) {
  const db = useDemoDb();
  const pathname = usePathname();
  const router = useRouter();
  const org = db.organizations.find((o) => o.slug === orgSlug);
  const base = `/app/${orgSlug}`;

  const links = [
    { href: `${base}/shows`, label: "Concursos" },
    { href: `${base}/athletes`, label: "Atletas" },
    { href: `${base}/horses`, label: "Caballos" },
    { href: `${base}/clubs`, label: "Clubes" },
  ];

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-line bg-ink text-chalk">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 md:px-8">
          <div className="flex items-center gap-6">
            <BrandMark tone="light" size="sm" href="/" />
            {org ? (
              <span className="hidden border-l border-chalk/20 pl-6 text-sm text-chalk/70 md:inline">
                {org.name}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            className="text-sm text-chalk/70 hover:text-chalk"
            onClick={() => {
              demoLogout();
              router.push("/login");
            }}
          >
            Salir
          </button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 pb-3 md:px-8">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-2 text-sm tracking-wide ${
                  active
                    ? "bg-chalk/10 text-chalk"
                    : "text-chalk/60 hover:text-chalk"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:px-8">
        {children}
      </main>
    </div>
  );
}
