"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { addLedger, markLedgerPaid, useDemoDb } from "@/lib/demo-store";

export default function BalancePage() {
  const params = useParams<{ org: string; showId: string }>();
  const db = useDemoDb();
  const show = db.shows.find((s) => s.id === params.showId);
  const athletes = db.athletes.filter(
    (a) => show && a.organization_id === show.organization_id,
  );
  const ledger = db.ledger_entries.filter((l) => l.show_id === params.showId);
  const [athleteId, setAthleteId] = useState("");
  const [concept, setConcept] = useState("Inscripción");
  const [amount, setAmount] = useState("45");
  const [kind, setKind] = useState<"charge" | "payment">("charge");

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

  if (!show) return <p>Concurso no encontrado</p>;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!athleteId) return;
    const cents = Math.round(Number(amount) * 100);
    if (!cents) return;
    addLedger({
      show_id: show!.id,
      athlete_id: athleteId,
      entry_id: null,
      concept: concept.trim() || "Cargo",
      amount_cents: cents,
      kind,
      paid_at: kind === "payment" ? new Date().toISOString() : null,
    });
    setAmount("45");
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
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `balance-${show.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
          <p className="mt-2 text-muted">Cargos y pagos internos (sin pasarela).</p>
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
                    onClick={() => markLedgerPaid(l.id, !l.paid_at)}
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
