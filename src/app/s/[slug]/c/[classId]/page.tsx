"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { LiveBadge } from "@/components/LiveBadge";
import {
  displayOrdenSalida,
  formatTiempoDisplay,
  isPauseEntry,
  pairEntries,
  participanteTieneResultado,
  rankClasificacion,
  statusLabel,
} from "@/lib/concurso-timing";
import { loadDb, useDemoDb } from "@/lib/demo-store";

export default function PublicClassPage() {
  const params = useParams<{ slug: string; classId: string }>();
  const db = useDemoDb();
  const [, setTick] = useState(0);

  // Polling ~8 s (modelo Mungia: sin WebSocket)
  useEffect(() => {
    const id = window.setInterval(() => {
      loadDb();
      setTick((t) => t + 1);
      window.dispatchEvent(new Event("merino-db"));
    }, 8000);
    return () => window.clearInterval(id);
  }, []);

  const show = db.shows.find((s) => s.slug === params.slug && s.is_published);
  const klass = db.classes.find(
    (c) =>
      c.id === params.classId &&
      c.is_published &&
      show &&
      c.show_id === show.id,
  );

  const entries = useMemo(
    () =>
      klass
        ? db.entries
            .filter((e) => e.class_id === klass.id)
            .sort((a, b) => a.start_order - b.start_order)
        : [],
    [db.entries, klass],
  );

  const ranked = useMemo(
    () =>
      rankClasificacion(
        entries.map((e) => ({
          entry: e,
          result: db.results.find((r) => r.entry_id === e.id),
        })),
      ),
    [entries, db.results],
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

  const pairs = pairEntries(entries);
  const hechos = pairs.filter((e) =>
    participanteTieneResultado(
      e,
      db.results.find((r) => r.entry_id === e.id),
    ),
  ).length;
  const showOrder =
    klass.orders_published && klass.status !== "finished";
  const hasResults = ranked.length > 0;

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
        <p className="mt-2 text-sm text-chalk/60">
          {klass.status === "finished"
            ? "Prueba finalizada"
            : hechos > 0
              ? `${hechos}/${pairs.length} con resultado`
              : `${pairs.length} inscritos`}
        </p>
      </header>

      <div className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 md:px-10">
        {hasResults ? (
          <section className="mb-12">
            <h2 className="text-xs tracking-[0.25em] uppercase text-muted">
              Clasificación
            </h2>
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {ranked.map(({ entry, result, place }) => {
                const a = entry.athlete_id
                  ? db.athletes.find((x) => x.id === entry.athlete_id)
                  : null;
                const h = entry.horse_id
                  ? db.horses.find((x) => x.id === entry.horse_id)
                  : null;
                const label = statusLabel(result?.status);
                return (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3 text-sm"
                  >
                    <span className="min-w-0">
                      <span className="mr-3 font-display text-lg text-brass">
                        {place}
                      </span>
                      {a ? `${a.first_name} ${a.last_name}` : "—"}
                      <span className="text-muted"> · {h?.name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-muted">
                      {label && result?.status !== "ok"
                        ? label
                        : `${result?.faults ?? 0} / ${formatTiempoDisplay(result?.time_seconds)}`}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        {showOrder ? (
          <section>
            <h2 className="text-xs tracking-[0.25em] uppercase text-muted">
              Orden de salida
            </h2>

            <ul className="mt-4 divide-y divide-line border-y border-line md:hidden">
              {entries.map((e) => {
                if (isPauseEntry(e)) {
                  return (
                    <li key={e.id} className="py-3 text-sm text-muted">
                      — PAUSA {e.pause_seconds ?? 60}s
                    </li>
                  );
                }
                const a = e.athlete_id
                  ? db.athletes.find((x) => x.id === e.athlete_id)
                  : null;
                const h = e.horse_id
                  ? db.horses.find((x) => x.id === e.horse_id)
                  : null;
                const r = db.results.find((x) => x.entry_id === e.id);
                const os = displayOrdenSalida(entries, e.id);
                const faultsLabel = participanteTieneResultado(e, r)
                  ? r?.status === "ok" || r?.status === "fuera_de_premio"
                    ? String(r.faults)
                    : statusLabel(r?.status)
                  : "—";
                const timeLabel =
                  r?.time_seconds != null
                    ? formatTiempoDisplay(r.time_seconds)
                    : "—";
                return (
                  <li key={e.id} className="flex gap-3 py-4">
                    <div className="w-12 shrink-0 text-center">
                      <p className="text-[10px] tracking-wider text-muted uppercase">
                        Ord
                      </p>
                      <p className="font-display text-lg">{os}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {a ? `${a.first_name} ${a.last_name}` : "—"}
                      </p>
                      <p className="truncate text-sm text-muted">
                        {h?.name ?? "—"}
                      </p>
                      <p className="mt-2 tabular-nums text-sm text-muted">
                        {faultsLabel} · {timeLabel}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="text-xs tracking-wider text-muted uppercase">
                  <tr className="border-b border-line">
                    <th className="py-3 pr-3">Ord</th>
                    <th className="pr-3">Jinete</th>
                    <th className="pr-3">Caballo</th>
                    <th className="pr-3">Faltas</th>
                    <th>Tiempo</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => {
                    if (isPauseEntry(e)) {
                      return (
                        <tr key={e.id} className="table-row text-muted">
                          <td className="py-3 pr-3">—</td>
                          <td colSpan={4}>
                            PAUSA {e.pause_seconds ?? 60}s
                          </td>
                        </tr>
                      );
                    }
                    const a = e.athlete_id
                      ? db.athletes.find((x) => x.id === e.athlete_id)
                      : null;
                    const h = e.horse_id
                      ? db.horses.find((x) => x.id === e.horse_id)
                      : null;
                    const r = db.results.find((x) => x.entry_id === e.id);
                    const os = displayOrdenSalida(entries, e.id);
                    return (
                      <tr key={e.id} className="table-row">
                        <td className="py-3 pr-3">{os}</td>
                        <td className="pr-3">
                          {a ? `${a.first_name} ${a.last_name}` : "—"}
                        </td>
                        <td className="pr-3">{h?.name ?? "—"}</td>
                        <td className="pr-3">
                          {participanteTieneResultado(e, r)
                            ? r?.status === "ok" ||
                              r?.status === "fuera_de_premio"
                              ? r.faults
                              : statusLabel(r?.status)
                            : "—"}
                        </td>
                        <td>
                          {r?.time_seconds != null
                            ? formatTiempoDisplay(r.time_seconds)
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : !hasResults ? (
          <p className="text-muted">
            Orden de salida no publicada todavía.
          </p>
        ) : null}
      </div>
    </main>
  );
}
