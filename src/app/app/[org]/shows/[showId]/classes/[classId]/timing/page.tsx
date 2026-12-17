"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LiveBadge } from "@/components/LiveBadge";
import {
  saveResult,
  setClassStatus,
  useDemoDb,
} from "@/lib/demo-store";

export default function TimingPage() {
  const params = useParams<{
    org: string;
    showId: string;
    classId: string;
  }>();
  const db = useDemoDb();
  const show = db.shows.find((s) => s.id === params.showId);
  const klass = db.classes.find((c) => c.id === params.classId);
  const entries = db.entries
    .filter((e) => e.class_id === params.classId)
    .sort((a, b) => a.start_order - b.start_order);

  const [activeEntryId, setActiveEntryId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [faults, setFaults] = useState(0);
  const startedAt = useRef<number | null>(null);
  const baseElapsed = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (startedAt.current == null) return;
      setElapsedMs(baseElapsed.current + (Date.now() - startedAt.current));
    }, 30);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (klass && klass.status !== "live") {
      setClassStatus(klass.id, "live");
    }
  }, [klass]);

  const active = useMemo(
    () => entries.find((e) => e.id === activeEntryId) || entries[0],
    [entries, activeEntryId],
  );

  useEffect(() => {
    if (active && !activeEntryId) setActiveEntryId(active.id);
  }, [active, activeEntryId]);

  if (!show || !klass) {
    return <p className="p-8 text-muted">Prueba no encontrada</p>;
  }

  const athlete = db.athletes.find((a) => a.id === active?.athlete_id);
  const horse = db.horses.find((h) => h.id === active?.horse_id);

  function start() {
    startedAt.current = Date.now();
    setRunning(true);
  }

  function stop() {
    if (startedAt.current != null) {
      baseElapsed.current =
        baseElapsed.current + (Date.now() - startedAt.current);
      setElapsedMs(baseElapsed.current);
    }
    startedAt.current = null;
    setRunning(false);
  }

  function reset() {
    setRunning(false);
    startedAt.current = null;
    baseElapsed.current = 0;
    setElapsedMs(0);
    setFaults(0);
  }

  function selectEntry(id: string) {
    reset();
    setActiveEntryId(id);
  }

  function saveOk() {
    if (!active) return;
    stop();
    const seconds = elapsedMs / 1000;
    saveResult(active.id, {
      faults,
      time_seconds: Number(seconds.toFixed(3)),
      status: "ok",
    });
  }

  function saveStatus(status: "dns" | "ret" | "eli") {
    if (!active) return;
    saveResult(active.id, { status, time_seconds: null, faults: 0 });
  }

  const secs = (elapsedMs / 1000).toFixed(2);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink text-chalk">
      <header className="flex items-center justify-between gap-3 border-b border-chalk/15 px-4 py-3 md:px-6">
        <div className="min-w-0">
          <Link
            href={`/app/${params.org}/shows/${show.id}`}
            className="text-xs tracking-wide text-chalk/60 hover:text-chalk"
          >
            ← Volver
          </Link>
          <p className="font-display mt-1 truncate text-lg tracking-wide sm:text-xl">
            {klass.name}
          </p>
        </div>
        <div className="shrink-0">
          <LiveBadge />
        </div>
      </header>

      {/* Móvil: selector horizontal de dorsales */}
      <div className="border-b border-chalk/15 md:hidden">
        <div className="flex gap-2 overflow-x-auto px-3 py-3">
          {entries.map((e) => {
            const selected = e.id === active?.id;
            const r = db.results.find((x) => x.entry_id === e.id);
            const done = r?.status && r.status !== "pending";
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => selectEntry(e.id)}
                className={`shrink-0 border px-3 py-2 text-sm tabular-nums ${
                  selected
                    ? "border-brass bg-brass/15 text-brass"
                    : done
                      ? "border-chalk/20 text-chalk/45"
                      : "border-chalk/25 text-chalk"
                }`}
              >
                {e.bib ?? e.start_order}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-0 md:grid-cols-[280px_1fr]">
        <aside className="hidden overflow-y-auto border-r border-chalk/15 md:block">
          <ul>
            {entries.map((e) => {
              const a = db.athletes.find((x) => x.id === e.athlete_id);
              const r = db.results.find((x) => x.entry_id === e.id);
              const selected = e.id === active?.id;
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => selectEntry(e.id)}
                    className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm ${
                      selected ? "bg-chalk/10" : "hover:bg-chalk/5"
                    }`}
                  >
                    <span>
                      <span className="text-brass">{e.bib ?? e.start_order}</span>{" "}
                      {a ? `${a.first_name} ${a.last_name}` : "—"}
                    </span>
                    <span className="text-xs text-chalk/50">
                      {r?.status === "ok" && r.time_seconds != null
                        ? `${r.time_seconds.toFixed(2)}s`
                        : r?.status !== "pending"
                          ? r?.status.toUpperCase()
                          : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 md:py-8">
          <div key={active?.id} className="dorsal-swap text-center">
            <p className="text-xs tracking-[0.3em] uppercase text-chalk/50">
              Dorsal
            </p>
            <p className="font-display mt-2 text-5xl text-brass sm:text-6xl md:text-8xl">
              {active?.bib ?? "—"}
            </p>
            <p className="mt-3 text-lg md:mt-4 md:text-2xl">
              {athlete
                ? `${athlete.first_name} ${athlete.last_name}`
                : "Selecciona salida"}
            </p>
            <p className="mt-1 text-chalk/60">{horse?.name}</p>
          </div>

          <p className="font-display mt-6 tabular-nums text-5xl tracking-wider sm:mt-10 sm:text-6xl md:text-8xl">
            {secs}
          </p>

          <div className="mt-6 flex w-full max-w-md flex-wrap justify-center gap-2 sm:mt-8">
            {!running ? (
              <button
                type="button"
                onClick={start}
                className="min-w-[7rem] flex-1 bg-live px-6 py-3.5 text-sm font-semibold tracking-wide sm:flex-none sm:px-8 sm:py-4"
              >
                Start
              </button>
            ) : (
              <button
                type="button"
                onClick={stop}
                className="min-w-[7rem] flex-1 bg-brass px-6 py-3.5 text-sm font-semibold tracking-wide text-ink sm:flex-none sm:px-8 sm:py-4"
              >
                Stop
              </button>
            )}
            <button
              type="button"
              onClick={reset}
              className="border border-chalk/30 px-5 py-3.5 text-sm sm:px-6 sm:py-4"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setFaults((f) => f + 4)}
              className="border border-chalk/30 px-5 py-3.5 text-sm sm:px-6 sm:py-4"
            >
              +4 faltas ({faults})
            </button>
            <button
              type="button"
              onClick={saveOk}
              className="bg-turf-mid px-5 py-3.5 text-sm font-semibold sm:px-6 sm:py-4"
            >
              Guardar
            </button>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-x-3 gap-y-2 text-xs">
            <button type="button" onClick={() => saveStatus("dns")} className="underline">
              DNS
            </button>
            <button type="button" onClick={() => saveStatus("ret")} className="underline">
              RET
            </button>
            <button type="button" onClick={() => saveStatus("eli")} className="underline">
              ELI
            </button>
            <button
              type="button"
              onClick={() => setClassStatus(klass.id, "finished")}
              className="underline"
            >
              Finalizar prueba
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
