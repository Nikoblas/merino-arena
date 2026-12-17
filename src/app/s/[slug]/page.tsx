"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { LiveBadge } from "@/components/LiveBadge";
import { useDemoDb } from "@/lib/demo-store";

export default function PublicShowPage() {
  const params = useParams<{ slug: string }>();
  const db = useDemoDb();
  const show = db.shows.find((s) => s.slug === params.slug && s.is_published);

  if (!show) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-5 py-20">
        <BrandMark />
        <p className="mt-8 text-muted">Concurso no encontrado o no publicado.</p>
        <Link href="/" className="mt-4 text-turf underline">
          Volver
        </Link>
      </main>
    );
  }

  const days = db.show_days
    .filter((d) => d.show_id === show.id)
    .sort((a, b) => a.sort_order - b.sort_order);
  const classes = db.classes
    .filter((c) => c.show_id === show.id && c.is_published)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-line bg-ink px-5 py-6 text-chalk md:px-10">
        <BrandMark tone="light" size="sm" />
        <h1 className="font-display mt-8 text-3xl tracking-wide md:text-5xl">
          {show.name}
        </h1>
        <p className="mt-3 text-chalk/70">
          {[show.venue, show.starts_on].filter(Boolean).join(" · ")}
        </p>
      </header>

      <div className="mx-auto w-full max-w-4xl flex-1 px-5 py-10 md:px-10">
        {days.map((day) => {
          const dayClasses = classes.filter((c) => c.show_day_id === day.id);
          if (dayClasses.length === 0) return null;
          return (
            <section key={day.id} className="mb-12">
              <h2 className="text-xs font-medium tracking-[0.28em] uppercase text-muted">
                {day.label || day.day_date}
              </h2>
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {dayClasses.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/s/${show.slug}/c/${c.id}`}
                      className="table-row flex items-center justify-between gap-3 py-4"
                    >
                      <div>
                        <p className="font-display text-xl tracking-wide">
                          {c.name}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          {c.height_cm ? `${c.height_cm} cm` : "Prueba"}
                        </p>
                      </div>
                      {c.status === "live" ? <LiveBadge /> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
