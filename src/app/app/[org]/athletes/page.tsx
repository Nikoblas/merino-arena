"use client";

import { FormEvent, useState } from "react";
import { useParams } from "next/navigation";
import { addAthlete, useDemoDb } from "@/lib/demo-store";

export default function AthletesPage() {
  const params = useParams<{ org: string }>();
  const db = useDemoDb();
  const org = db.organizations.find((o) => o.slug === params.org)!;
  const athletes = db.athletes.filter((a) => a.organization_id === org.id);
  const clubs = db.clubs.filter((c) => c.organization_id === org.id);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [clubId, setClubId] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    addAthlete({
      organization_id: org.id,
      club_id: clubId || null,
      first_name: first.trim(),
      last_name: last.trim(),
    });
    setFirst("");
    setLast("");
  }

  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide">Atletas</h1>
      <form
        onSubmit={onSubmit}
        className="mt-8 grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]"
      >
        <input
          className="border border-line bg-chalk px-3 py-3"
          placeholder="Nombre"
          value={first}
          onChange={(e) => setFirst(e.target.value)}
          required
        />
        <input
          className="border border-line bg-chalk px-3 py-3"
          placeholder="Apellidos"
          value={last}
          onChange={(e) => setLast(e.target.value)}
          required
        />
        <select
          className="border border-line bg-chalk px-3 py-3"
          value={clubId}
          onChange={(e) => setClubId(e.target.value)}
        >
          <option value="">Sin club</option>
          {clubs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="submit" className="bg-ink px-5 py-3 text-sm text-chalk">
          Añadir
        </button>
      </form>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {athletes.map((a) => {
          const club = clubs.find((c) => c.id === a.club_id);
          return (
            <li
              key={a.id}
              className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3 text-sm"
            >
              <span className="min-w-0">
                {a.first_name} {a.last_name}
              </span>
              <span className="shrink-0 text-muted">{club?.name ?? "—"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
