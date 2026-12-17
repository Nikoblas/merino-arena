"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import {
  displayOrdenSalida,
  formatTiempoDisplay,
  isPauseEntry,
  rankClasificacion,
  statusLabel,
} from "@/lib/concurso-timing";
import { useDemoDb } from "@/lib/demo-store";

type Doc = "order" | "results";

export default function ClassPrintPage() {
  return (
    <Suspense fallback={<p className="text-muted">Cargando…</p>}>
      <ClassPrintInner />
    </Suspense>
  );
}

function ClassPrintInner() {
  const params = useParams<{
    org: string;
    showId: string;
    classId: string;
  }>();
  const search = useSearchParams();
  const doc: Doc = search.get("doc") === "results" ? "results" : "order";
  const db = useDemoDb();

  const show = db.shows.find((s) => s.id === params.showId);
  const klass = db.classes.find((c) => c.id === params.classId);
  const day = db.show_days.find((d) => d.id === klass?.show_day_id);

  const entries = useMemo(
    () =>
      db.entries
        .filter((e) => e.class_id === params.classId)
        .sort((a, b) => a.start_order - b.start_order),
    [db.entries, params.classId],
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
    return <p className="text-muted">Prueba no encontrada.</p>;
  }

  const backHref = `/app/${params.org}/shows/${show.id}`;
  const basePrint = `/app/${params.org}/shows/${show.id}/classes/${klass.id}/print`;
  const meta = [
    day?.label || day?.day_date,
    klass.height_cm != null
      ? klass.height_cm === 0
        ? "Cruzadas"
        : `${klass.height_cm} cm`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="print-sheet">
      <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={backHref} className="text-sm text-muted hover:text-ink">
            ← Concurso
          </Link>
          <span className="text-muted">·</span>
          <Link
            href={`${basePrint}?doc=order`}
            className={`text-sm ${doc === "order" ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
          >
            Orden de salida
          </Link>
          <Link
            href={`${basePrint}?doc=results`}
            className={`text-sm ${doc === "results" ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
          >
            Resultados
          </Link>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="bg-ink px-4 py-2 text-sm text-chalk hover:bg-turf"
        >
          Imprimir
        </button>
      </div>

      <header className="border-b border-ink pb-4">
        <h1 className="font-display text-3xl tracking-wide">{show.name}</h1>
        <p className="mt-1 text-lg">{klass.name}</p>
        {meta ? <p className="mt-1 text-sm text-muted">{meta}</p> : null}
        <p className="mt-3 text-sm font-semibold tracking-wide uppercase">
          {doc === "order" ? "Orden de salida" : "Resultados"}
        </p>
      </header>

      {doc === "order" ? (
        <table className="print-table mt-6 w-full text-left text-sm">
          <thead>
            <tr>
              <th className="w-14">Ord</th>
              <th>Jinete</th>
              <th>Lic. jinete</th>
              <th>Caballo</th>
              <th>Lic. caballo</th>
              <th>Club</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-muted">
                  Sin inscritos.
                </td>
              </tr>
            ) : (
              entries.map((e) => {
                if (isPauseEntry(e)) {
                  return (
                    <tr key={e.id}>
                      <td>—</td>
                      <td colSpan={5}>PAUSA {e.pause_seconds ?? 60}s</td>
                    </tr>
                  );
                }
                const ath = e.athlete_id
                  ? db.athletes.find((a) => a.id === e.athlete_id)
                  : null;
                const hor = e.horse_id
                  ? db.horses.find((h) => h.id === e.horse_id)
                  : null;
                const club = db.clubs.find((c) => c.id === e.club_id);
                const os = displayOrdenSalida(entries, e.id);
                return (
                  <tr key={e.id}>
                    <td>{os}</td>
                    <td>
                      {ath ? `${ath.first_name} ${ath.last_name}` : "—"}
                    </td>
                    <td>{ath?.license || "—"}</td>
                    <td>{hor?.name ?? "—"}</td>
                    <td>{hor?.license || "—"}</td>
                    <td>{club?.name ?? "—"}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      ) : (
        <table className="print-table mt-6 w-full text-left text-sm">
          <thead>
            <tr>
              <th className="w-14">Puesto</th>
              <th>Jinete</th>
              <th>Caballo</th>
              <th>Club</th>
              <th>Faltas</th>
              <th>Tiempo</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {ranked.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-muted">
                  Aún no hay resultados.
                </td>
              </tr>
            ) : (
              ranked.map(({ entry, result, place }) => {
                const ath = entry.athlete_id
                  ? db.athletes.find((a) => a.id === entry.athlete_id)
                  : null;
                const hor = entry.horse_id
                  ? db.horses.find((h) => h.id === entry.horse_id)
                  : null;
                const club = db.clubs.find((c) => c.id === entry.club_id);
                const label = statusLabel(result?.status);
                return (
                  <tr key={entry.id}>
                    <td>{place}</td>
                    <td>
                      {ath ? `${ath.first_name} ${ath.last_name}` : "—"}
                    </td>
                    <td>{hor?.name ?? "—"}</td>
                    <td>{club?.name ?? "—"}</td>
                    <td>
                      {result?.status === "ok" ||
                      result?.status === "fuera_de_premio"
                        ? result.faults
                        : "—"}
                    </td>
                    <td>{formatTiempoDisplay(result?.time_seconds)}</td>
                    <td>{label || "OK"}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      )}

      <p className="mt-10 text-xs text-muted print:mt-8">
        Generado {new Date().toLocaleString("es-ES")}
      </p>
    </div>
  );
}
