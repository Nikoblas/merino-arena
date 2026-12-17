"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { LiveBadge } from "@/components/LiveBadge";
import { useDemoDb } from "@/lib/demo-store";

export default function PublicClassPage() {
  const params = useParams<{ slug: string; classId: string }>();
  const db = useDemoDb();
  const show = db.shows.find((s) => s.slug === params.slug && s.is_published);
  const klass = db.classes.find(
    (c) =>
      c.id === params.classId &&
      c.is_published &&
      show &&
      c.show_id === show.id,
  );

  if (!show || !klass) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-5 py-20">
        <p className="text-muted">Prueba no disponible.</p>
        <Link href="/" className="mt-4 text-turf underline">
          Inicio
        </Link>
      </main>
    );
  }

  const entries = db.entries
    .filter((e) => e.class_id === klass.id)
    .sort((a, b) => a.start_order - b.start_order);

  const ranked = [...entries]
    .map((e) => ({
      entry: e,
      result: db.results.find((r) => r.entry_id === e.id),
    }))
    .filter((x) => x.result?.status === "ok")
    .sort((a, b) => (a.result!.rank ?? 999) - (b.result!.rank ?? 999));

  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-line bg-ink px-5 py-6 text-chalk md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrandMark tone="light" size="sm" />
          {klass.status === "live" ? <LiveBadge /> : null}
        </div>
        <Link
          href={`/s/${show.slug}`}
          className="mt-6 inline-block text-sm text-chalk/60 hover:text-chalk"
        >
          ← {show.name}
        </Link>
        <h1 className="font-display mt-3 text-3xl tracking-wide md:text-4xl">
          {klass.name}
        </h1>
      </header>

      <div className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 md:px-10">
        <h2 className="text-xs tracking-[0.25em] uppercase text-muted">
          Lista de salida
        </h2>

        {/* Móvil: tarjetas */}
        <ul className="mt-4 divide-y divide-line border-y border-line md:hidden">
          {entries.map((e) => {
            const a = db.athletes.find((x) => x.id === e.athlete_id);
            const h = db.horses.find((x) => x.id === e.horse_id);
            const r = db.results.find((x) => x.entry_id === e.id);
            const faultsLabel =
              r?.status === "ok"
                ? String(r.faults)
                : r?.status !== "pending"
                  ? r?.status.toUpperCase()
                  : "—";
            const timeLabel =
              r?.status === "ok" && r.time_seconds != null
                ? r.time_seconds.toFixed(2)
                : "—";
            return (
              <li key={e.id} className="flex gap-3 py-4">
                <div className="w-12 shrink-0 text-center">
                  <p className="text-[10px] tracking-wider text-muted uppercase">
                    Ord
                  </p>
                  <p className="font-display text-lg">{e.start_order}</p>
                  <p className="mt-1 font-semibold text-turf">{e.bib ?? "—"}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {a ? `${a.first_name} ${a.last_name}` : "—"}
                  </p>
                  <p className="truncate text-sm text-muted">{h?.name ?? "—"}</p>
                  <p className="mt-2 tabular-nums text-sm text-muted">
                    {faultsLabel} · {timeLabel}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Escritorio: tabla */}
        <div className="mt-4 hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="text-xs tracking-wider text-muted uppercase">
              <tr className="border-b border-line">
                <th className="py-3 pr-3">Ord</th>
                <th className="pr-3">Dorsal</th>
                <th className="pr-3">Atleta</th>
                <th className="pr-3">Caballo</th>
                <th className="pr-3">Faltas</th>
                <th>Tiempo</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => {
                const a = db.athletes.find((x) => x.id === e.athlete_id);
                const h = db.horses.find((x) => x.id === e.horse_id);
                const r = db.results.find((x) => x.entry_id === e.id);
                return (
                  <tr key={e.id} className="table-row">
                    <td className="py-3 pr-3">{e.start_order}</td>
                    <td className="pr-3 font-semibold text-turf">{e.bib ?? "—"}</td>
                    <td className="pr-3">
                      {a ? `${a.first_name} ${a.last_name}` : "—"}
                    </td>
                    <td className="pr-3">{h?.name ?? "—"}</td>
                    <td className="pr-3">
                      {r?.status === "ok" ? r.faults : r?.status !== "pending" ? r?.status.toUpperCase() : "—"}
                    </td>
                    <td>
                      {r?.status === "ok" && r.time_seconds != null
                        ? `${r.time_seconds.toFixed(2)}`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {ranked.length > 0 ? (
          <section className="mt-12">
            <h2 className="text-xs tracking-[0.25em] uppercase text-muted">
              Clasificación
            </h2>
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {ranked.map(({ entry, result }, idx) => {
                const a = db.athletes.find((x) => x.id === entry.athlete_id);
                const h = db.horses.find((x) => x.id === entry.horse_id);
                return (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3 text-sm"
                  >
                    <span className="min-w-0">
                      <span className="mr-3 font-display text-lg text-brass">
                        {result?.rank ?? idx + 1}
                      </span>
                      {a ? `${a.first_name} ${a.last_name}` : "—"}
                      <span className="text-muted"> · {h?.name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-muted">
                      {result?.faults} / {result?.time_seconds?.toFixed(2)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}
      </div>
    </main>
  );
}
