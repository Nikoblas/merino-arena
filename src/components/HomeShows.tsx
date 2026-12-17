"use client";

import Link from "next/link";
import { LiveBadge } from "./LiveBadge";
import { useDemoDb } from "@/lib/demo-store";

export function HomeShows() {
  const db = useDemoDb();
  const shows = db.shows.filter((s) => s.is_published);

  if (shows.length === 0) {
    return (
      <p className="border border-line bg-chalk-dim/40 px-5 py-8 text-muted">
        Aún no hay concursos publicados. Entra al panel y publica el primero.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-line border-y border-line">
      {shows.map((show) => {
        const live = db.classes.some(
          (c) => c.show_id === show.id && c.status === "live" && c.is_published,
        );
        return (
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
              {live ? <LiveBadge /> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
