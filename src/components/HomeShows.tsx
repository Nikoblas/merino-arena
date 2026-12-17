"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LiveBadge } from "./LiveBadge";
import { useDemoDb } from "@/lib/demo-store";
import { getSupabaseBrowser, hasSupabaseEnv } from "@/lib/supabase/browser";
import type { Show } from "@/lib/types";

type PubShow = Pick<
  Show,
  "id" | "name" | "slug" | "venue" | "starts_on" | "is_published"
> & { live?: boolean };

export function HomeShows() {
  const demo = useDemoDb();
  const [shows, setShows] = useState<PubShow[]>([]);
  const [loading, setLoading] = useState(hasSupabaseEnv());

  useEffect(() => {
    function fromDemo(): PubShow[] {
      return demo.shows
        .filter((s) => s.is_published)
        .map((s) => ({
          ...s,
          live: demo.classes.some(
            (c) => c.show_id === s.id && c.status === "live" && c.is_published,
          ),
        }));
    }

    if (!hasSupabaseEnv()) {
      setShows(fromDemo());
      setLoading(false);
      return;
    }

    const sb = getSupabaseBrowser();
    if (!sb) {
      setShows(fromDemo());
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      const { data, error } = await sb
        .from("shows")
        .select("id,name,slug,venue,starts_on,is_published")
        .eq("is_published", true)
        .order("starts_on", { ascending: true });
      if (cancelled) return;
      if (error) {
        console.error(error);
        setShows(fromDemo());
        setLoading(false);
        return;
      }
      const list = (data || []) as PubShow[];
      // Si Supabase aún no tiene concursos, mostrar el seed local (Azkorra).
      if (list.length === 0) {
        setShows(fromDemo());
        setLoading(false);
        return;
      }
      const withLive = await Promise.all(
        list.map(async (s) => {
          const { count } = await sb
            .from("classes")
            .select("id", { count: "exact", head: true })
            .eq("show_id", s.id)
            .eq("status", "live")
            .eq("is_published", true);
          return { ...s, live: (count || 0) > 0 };
        }),
      );
      setShows(withLive);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [demo]);

  if (loading) {
    return <p className="text-muted">Cargando concursos…</p>;
  }

  if (shows.length === 0) {
    return (
      <p className="border border-line bg-chalk-dim/40 px-5 py-8 text-muted">
        Aún no hay concursos publicados. Entra al panel y publica el primero.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-line border-y border-line">
      {shows.map((show) => (
        <li key={show.id}>
          <Link
            href={`/s/${show.slug}`}
            className="table-row flex items-center justify-between gap-4 px-1 py-5 transition-colors"
          >
            <div>
              <p className="font-display text-xl tracking-wide">{show.name}</p>
              <p className="mt-1 text-sm text-muted">
                {[show.venue, show.starts_on].filter(Boolean).join(" · ")}
              </p>
            </div>
            {show.live ? <LiveBadge /> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
