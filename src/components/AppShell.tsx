"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandMark } from "./BrandMark";
import { getSupabaseBrowser } from "@/lib/supabase/browser";

export function AppShell({
  orgSlug,
  orgName,
  isPlatformAdmin = false,
  children,
}: {
  orgSlug: string;
  orgName?: string;
  isPlatformAdmin?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const base = `/app/${orgSlug}`;

  const links = [
    { href: `${base}/shows`, label: "Concursos" },
    { href: `${base}/athletes`, label: "Jinetes" },
    { href: `${base}/horses`, label: "Caballos" },
    { href: `${base}/clubs`, label: "Clubes" },
    ...(isPlatformAdmin
      ? [{ href: `${base}/users`, label: "Usuarios" }]
      : []),
  ];

  async function logout() {
    const sb = getSupabaseBrowser();
    if (sb) await sb.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-ink text-chalk">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4 md:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <BrandMark tone="light" size="sm" href="/" />
            {orgName ? (
              <span className="hidden truncate border-l border-chalk/20 pl-4 text-sm text-chalk/70 sm:inline md:pl-6">
                {orgName}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            className="shrink-0 text-sm text-chalk/70 hover:text-chalk"
            onClick={() => void logout()}
          >
            Salir
          </button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-3 sm:px-5 md:px-8">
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
