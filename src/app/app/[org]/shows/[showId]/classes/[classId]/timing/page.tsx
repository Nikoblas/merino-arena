"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LiveBadge } from "@/components/LiveBadge";
import { getSupabaseBrowser } from "@/lib/supabase/browser";

type Row = {
  id: string;
  start_order: number;
  bib: number | null;
  athlete_id: string | null;
  horse_id: string | null;
  athletes?: { first_name: string; last_name: string } | null;
  horses?: { name: string } | null;
  result?: {
    id: string;
    faults: number;
    time_seconds: number | null;
    status: string;
  } | null;
};

export default function TimingPage() {
  const params = useParams<{
    org: string;
    showId: string;
    classId: string;
  }>();
  const sb = getSupabaseBrowser();
  const [className, setClassName] = useState("");
  const [entries, setEntries] = useState<Row[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [faults, setFaults] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const startedAt = useRef<number | null>(null);
  const baseElapsed = useRef(0);

  const load = useCallback(async () => {
    if (!sb) return;
    const { data: klass } = await sb
      .from("classes")
      .select("id,name,status")
      .eq("id", params.classId)
      .maybeSingle();
    if (!klass) {
      setError("Prueba no encontrada");
      setLoading(false);
      return;
    }
    setClassName(klass.name);
    if (klass.status !== "live") {
      await sb
        .from("classes")
        .update({ status: "live" })
        .eq("id", params.classId);
    }
    const { data: ents } = await sb
      .from("entries")
      .select(
        "id,start_order,bib,athlete_id,horse_id,athletes(first_name,last_name),horses(name)",
      )
      .eq("class_id", params.classId)
      .order("start_order");
    const rows = (ents || []) as unknown as Row[];
    const ids = rows.map((r) => r.id);
    let results: Array<{
      id: string;
      entry_id: string;
      faults: number;
      time_seconds: number | null;
      status: string;
    }> = [];
    if (ids.length) {
      const { data: res } = await sb
        .from("results")
        .select("id,entry_id,faults,time_seconds,status")
        .in("entry_id", ids);
      results = (res || []) as typeof results;
    }
    const merged = rows.map((r) => ({
      ...r,
      result: results.find((x) => x.entry_id === r.id) || null,
    }));
    setEntries(merged);
    if (!activeId && merged[0]) setActiveId(merged[0].id);
    setLoading(false);
  }, [sb, params.classId, activeId]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.classId]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (startedAt.current == null) return;
      setElapsedMs(baseElapsed.current + (Date.now() - startedAt.current));
    }, 30);
    return () => window.clearInterval(id);
  }, [running]);

  const active = useMemo(
    () => entries.find((e) => e.id === activeId) || entries[0],
    [entries, activeId],
  );

  function start() {
    startedAt.current = Date.now();
    setRunning(true);
  }

  function stop() {
    if (startedAt.current != null) {
      baseElapsed.current += Date.now() - startedAt.current;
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
    setActiveId(id);
  }

  async function saveOk() {
    if (!sb || !active) return;
    stop();
    const seconds = Number((elapsedMs / 1000).toFixed(3));
    const payload = {
      entry_id: active.id,
      faults,
      time_seconds: seconds,
      status: "ok",
      updated_at: new Date().toISOString(),
    };
    if (active.result?.id) {
      await sb.from("results").update(payload).eq("id", active.result.id);
    } else {
      await sb.from("results").insert(payload);
    }
    await load();
  }

  async function saveStatus(status: "dns" | "ret" | "eli") {
    if (!sb || !active) return;
    const payload = {
      entry_id: active.id,
      faults: 0,
      time_seconds: null,
      status,
      updated_at: new Date().toISOString(),
    };
    if (active.result?.id) {
      await sb.from("results").update(payload).eq("id", active.result.id);
    } else {
      await sb.from("results").insert(payload);
    }
    await load();
  }

  async function finishClass() {
    if (!sb) return;
    await sb
      .from("classes")
      .update({ status: "finished" })
      .eq("id", params.classId);
  }

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink text-chalk">
        Cargando cronómetro…
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink text-chalk gap-4">
        <p>{error}</p>
        <Link href={`/app/${params.org}/shows/${params.showId}`}>Volver</Link>
      </div>
    );
  }

  const secs = (elapsedMs / 1000).toFixed(2);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink text-chalk">
      <header className="flex items-center justify-between gap-3 border-b border-chalk/15 px-4 py-3 md:px-6">
        <div>
          <Link
            href={`/app/${params.org}/shows/${params.showId}`}
            className="text-xs tracking-wide text-chalk/60 hover:text-chalk"
          >
            ← Volver
          </Link>
          <p className="font-display mt-1 text-xl tracking-wide">{className}</p>
        </div>
        <LiveBadge />
      </header>

      <div className="grid flex-1 gap-0 md:grid-cols-[280px_1fr]">
        <aside className="overflow-y-auto border-b border-chalk/15 md:border-b-0 md:border-r">
          <ul>
            {entries.map((e) => {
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
                      <span className="text-brass">
                        {e.bib ?? e.start_order}
                      </span>{" "}
                      {e.athletes
                        ? `${e.athletes.first_name} ${e.athletes.last_name}`
                        : "—"}
                    </span>
                    <span className="text-xs text-chalk/50">
                      {e.result?.status === "ok" && e.result.time_seconds != null
                        ? `${e.result.time_seconds.toFixed(2)}s`
                        : e.result?.status && e.result.status !== "pending"
                          ? e.result.status.toUpperCase()
                          : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="flex flex-col items-center justify-center px-4 py-8">
          <div key={active?.id} className="dorsal-swap text-center">
            <p className="text-xs tracking-[0.3em] uppercase text-chalk/50">
              Dorsal
            </p>
            <p className="font-display mt-2 text-6xl text-brass md:text-8xl">
              {active?.bib ?? active?.start_order ?? "—"}
            </p>
            <p className="mt-4 text-xl md:text-2xl">
              {active?.athletes
                ? `${active.athletes.first_name} ${active.athletes.last_name}`
                : "Selecciona salida"}
            </p>
            <p className="mt-1 text-chalk/60">{active?.horses?.name}</p>
          </div>

          <p className="font-display mt-10 tabular-nums text-6xl tracking-wider md:text-8xl">
            {secs}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {!running ? (
              <button
                type="button"
                onClick={start}
                className="bg-live px-8 py-4 text-sm font-semibold tracking-wide"
              >
                Start
              </button>
            ) : (
              <button
                type="button"
                onClick={stop}
                className="bg-brass px-8 py-4 text-sm font-semibold tracking-wide text-ink"
              >
                Stop
              </button>
            )}
            <button
              type="button"
              onClick={reset}
              className="border border-chalk/30 px-6 py-4 text-sm"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setFaults((f) => f + 4)}
              className="border border-chalk/30 px-6 py-4 text-sm"
            >
              +4 faltas ({faults})
            </button>
            <button
              type="button"
              onClick={() => void saveOk()}
              className="bg-turf-mid px-6 py-4 text-sm font-semibold"
            >
              Guardar
            </button>
          </div>
          <div className="mt-4 flex gap-2 text-xs">
            <button type="button" onClick={() => void saveStatus("dns")} className="underline">
              DNS
            </button>
            <button type="button" onClick={() => void saveStatus("ret")} className="underline">
              RET
            </button>
            <button type="button" onClick={() => void saveStatus("eli")} className="underline">
              ELI
            </button>
            <button
              type="button"
              onClick={() => void finishClass()}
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
