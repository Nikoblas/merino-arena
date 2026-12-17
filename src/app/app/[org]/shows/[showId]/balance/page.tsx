"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Athlete, LedgerEntry, Show } from "@/lib/types";

export default function BalancePage() {
  const params = useParams<{ org: string; showId: string }>();
  const sb = getSupabaseBrowser();
  const [show, setShow] = useState<Show | null>(null);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [athleteId, setAthleteId] = useState("");
  const [concept, setConcept] = useState("Inscripción");
  const [amount, setAmount] = useState("45");
  const [kind, setKind] = useState<"charge" | "payment">("charge");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!sb) return;
    const { data: s } = await sb
      .from("shows")
      .select("*")
      .eq("id", params.showId)
      .maybeSingle();
    if (!s) {
      setShow(null);
      setLoading(false);
      return;
    }
    setShow(s as Show);
    const [aRes, lRes] = await Promise.all([
      sb
        .from("athletes")
        .select("*")
        .eq("organization_id", s.organization_id)
        .order("last_name"),
      sb
        .from("ledger_entries")
        .select("*")
        .eq("show_id", params.showId)
        .order("created_at", { ascending: false }),
    ]);
    setAthletes((aRes.data || []) as Athlete[]);
    setLedger((lRes.data || []) as LedgerEntry[]);
    setLoading(false);
  }, [sb, params.showId]);

  useEffect(() => {
    void load();
  }, [load]);

  const balances = useMemo(() => {
    const map = new Map<
      string,
      { athleteId: string; charges: number; payments: number }
    >();
    for (const row of ledger) {
      const cur = map.get(row.athlete_id) || {
        athleteId: row.athlete_id,
        charges: 0,
        payments: 0,
      };
      if (row.kind === "charge") cur.charges += row.amount_cents;
      else cur.payments += row.amount_cents;
      map.set(row.athlete_id, cur);
    }
    return Array.from(map.values());
  }, [ledger]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!sb || !show || !athleteId) return;
    const cents = Math.round(Number(amount) * 100);
    if (!cents) return;
    setError("");
    const { error: err } = await sb.from("ledger_entries").insert({
      show_id: show.id,
      athlete_id: athleteId,
      entry_id: null,
      concept: concept.trim() || "Cargo",
      amount_cents: cents,
      kind,
      paid_at: kind === "payment" ? new Date().toISOString() : null,
    });
    if (err) {
      setError(err.message);
      return;
    }
    await load();
  }

  async function markPaid(id: string, paid: boolean) {
    if (!sb) return;
    await sb
      .from("ledger_entries")
      .update({ paid_at: paid ? new Date().toISOString() : null })
      .eq("id", id);
    await load();
  }

  function exportCsv() {
    if (!show) return;
    const lines = [
      "atleta,concepto,tipo,importe_eur,pagado",
      ...ledger.map((l) => {
        const a = athletes.find((x) => x.id === l.athlete_id);
        const name = a ? `${a.first_name} ${a.last_name}` : l.athlete_id;
        return [
          `"${name}"`,
          `"${l.concept}"`,
          l.kind,
          (l.amount_cents / 100).toFixed(2),
          l.paid_at ? "si" : "no",
        ].join(",");
      }),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `balance-${show.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <p className="text-muted">Cargando…</p>;
  if (!show) {
    return (
      <div>
        <p className="text-live">Concurso no encontrado</p>
        <Link
          href={`/app/${params.org}/shows`}
          className="mt-4 inline-block text-turf underline"
        >
          Volver
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/app/${params.org}/shows/${show.id}`}
            className="text-sm text-muted hover:text-ink"
          >
            ← {show.name}
          </Link>
          <h1 className="font-display mt-2 text-3xl tracking-wide">Balance</h1>
          <p className="mt-2 text-muted">
            Cargos y pagos internos (sin pasarela).
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="border border-line px-4 py-2 text-sm hover:bg-chalk-dim"
        >
          Exportar CSV
        </button>
      </div>

      <form
        onSubmit={onSubmit}
        className="grid gap-2 border border-line bg-white/40 p-5 md:grid-cols-5"
      >
        <select
          className="border border-line bg-chalk px-3 py-2"
          value={athleteId}
          onChange={(e) => setAthleteId(e.target.value)}
          required
        >
          <option value="">Atleta</option>
          {athletes.map((a) => (
            <option key={a.id} value={a.id}>
              {a.first_name} {a.last_name}
            </option>
          ))}
        </select>
        <input
          className="border border-line bg-chalk px-3 py-2"
          value={concept}
          onChange={(e) => setConcept(e.target.value)}
          placeholder="Concepto"
        />
        <input
          className="border border-line bg-chalk px-3 py-2"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Importe €"
        />
        <select
          className="border border-line bg-chalk px-3 py-2"
          value={kind}
          onChange={(e) => setKind(e.target.value as "charge" | "payment")}
        >
          <option value="charge">Cargo</option>
          <option value="payment">Pago</option>
        </select>
        <button type="submit" className="bg-ink px-4 py-2 text-sm text-chalk">
          Registrar
        </button>
      </form>
      {error ? <p className="text-sm text-live">{error}</p> : null}

      <section>
        <h2 className="font-display text-xl tracking-wide">Saldos</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {balances.map((b) => {
            const a = athletes.find((x) => x.id === b.athleteId);
            const due = b.charges - b.payments;
            return (
              <li
                key={b.athleteId}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <span>
                  {a ? `${a.first_name} ${a.last_name}` : b.athleteId}
                </span>
                <span className={due > 0 ? "text-live" : "text-turf"}>
                  {(due / 100).toFixed(2)} €
                </span>
              </li>
            );
          })}
          {balances.length === 0 ? (
            <li className="py-3 text-sm text-muted">Sin movimientos.</li>
          ) : null}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-xl tracking-wide">Movimientos</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {ledger.map((l) => {
            const a = athletes.find((x) => x.id === l.athlete_id);
            return (
              <li
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p>
                    {a ? `${a.first_name} ${a.last_name}` : "—"} · {l.concept}
                  </p>
                  <p className="text-muted">
                    {l.kind === "charge" ? "Cargo" : "Pago"} ·{" "}
                    {(l.amount_cents / 100).toFixed(2)} €
                  </p>
                </div>
                {l.kind === "charge" ? (
                  <button
                    type="button"
                    className="border border-line px-3 py-1.5 text-xs"
                    onClick={() => void markPaid(l.id, !l.paid_at)}
                  >
                    {l.paid_at ? "Marcar impagado" : "Marcar pagado"}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
