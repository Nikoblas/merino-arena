"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  addClass,
  addEntry,
  addShowDay,
  togglePublishClass,
  useDemoDb,
} from "@/lib/demo-store";

export default function ShowDetailPage() {
  const params = useParams<{ org: string; showId: string }>();
  const db = useDemoDb();
  const show = db.shows.find((s) => s.id === params.showId);
  const days = db.show_days
    .filter((d) => d.show_id === params.showId)
    .sort((a, b) => a.sort_order - b.sort_order || a.day_date.localeCompare(b.day_date));
  const classes = db.classes.filter((c) => c.show_id === params.showId);
  const athletes = db.athletes.filter(
    (a) => show && a.organization_id === show.organization_id,
  );
  const horses = db.horses.filter(
    (h) => show && h.organization_id === show.organization_id,
  );
  const clubs = db.clubs.filter(
    (c) => show && c.organization_id === show.organization_id,
  );

  const [dayDate, setDayDate] = useState(new Date().toISOString().slice(0, 10));
  const [dayLabel, setDayLabel] = useState("");
  const [className, setClassName] = useState("");
  const [height, setHeight] = useState("120");
  const [dayId, setDayId] = useState("");
  const [entryClassId, setEntryClassId] = useState("");
  const [athleteId, setAthleteId] = useState("");
  const [horseId, setHorseId] = useState("");
  const [bib, setBib] = useState("");

  const selectedDayId = dayId || days[0]?.id || "";

  const entriesByClass = useMemo(() => {
    const map: Record<string, typeof db.entries> = {};
    for (const c of classes) {
      map[c.id] = db.entries
        .filter((e) => e.class_id === c.id)
        .sort((a, b) => a.start_order - b.start_order);
    }
    return map;
  }, [classes, db.entries]);

  if (!show) {
    return <p className="text-muted">Concurso no encontrado.</p>;
  }

  function createDay(e: FormEvent) {
    e.preventDefault();
    addShowDay({
      show_id: show!.id,
      day_date: dayDate,
      label: dayLabel || undefined,
      sort_order: days.length,
    });
    setDayLabel("");
  }

  function createClass(e: FormEvent) {
    e.preventDefault();
    if (!selectedDayId || !className.trim()) return;
    addClass({
      show_id: show!.id,
      show_day_id: selectedDayId,
      name: className.trim(),
      height_cm: Number(height) || undefined,
      is_published: false,
      sort_order: classes.filter((c) => c.show_day_id === selectedDayId).length,
    });
    setClassName("");
  }

  function createEntry(e: FormEvent) {
    e.preventDefault();
    if (!entryClassId || !athleteId || !horseId) return;
    const athlete = athletes.find((a) => a.id === athleteId);
    const existing = entriesByClass[entryClassId] || [];
    addEntry({
      class_id: entryClassId,
      athlete_id: athleteId,
      horse_id: horseId,
      club_id: athlete?.club_id ?? null,
      start_order: existing.length + 1,
      bib: bib ? Number(bib) : existing.length + 1,
    });
    setBib("");
  }

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.25em] uppercase text-muted">Concurso</p>
          <h1 className="font-display mt-2 text-3xl tracking-wide">{show.name}</h1>
          <p className="mt-2 text-sm text-muted">
            {show.venue} · /s/{show.slug}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/app/${params.org}/shows/${show.id}/balance`}
            className="border border-line px-4 py-2 text-sm hover:bg-chalk-dim"
          >
            Balance
          </Link>
          <Link
            href={`/s/${show.slug}`}
            className="bg-ink px-4 py-2 text-sm text-chalk hover:bg-turf"
          >
            Vista pública
          </Link>
        </div>
      </div>

      <section>
        <h2 className="font-display text-2xl tracking-wide">Días</h2>
        <form onSubmit={createDay} className="mt-4 flex flex-wrap gap-2">
          <input
            type="date"
            className="border border-line bg-chalk px-3 py-2"
            value={dayDate}
            onChange={(e) => setDayDate(e.target.value)}
          />
          <input
            placeholder="Etiqueta (Día 1)"
            className="border border-line bg-chalk px-3 py-2"
            value={dayLabel}
            onChange={(e) => setDayLabel(e.target.value)}
          />
          <button type="submit" className="bg-turf px-4 py-2 text-sm text-chalk">
            Añadir día
          </button>
        </form>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {days.map((d) => (
            <li key={d.id} className="py-3 text-sm">
              <span className="font-medium">{d.label || d.day_date}</span>
              <span className="ml-3 text-muted">{d.day_date}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-wide">Pruebas</h2>
        <form
          onSubmit={createClass}
          className="mt-4 grid gap-2 md:grid-cols-[1fr_1fr_120px_auto]"
        >
          <select
            className="border border-line bg-chalk px-3 py-2"
            value={selectedDayId}
            onChange={(e) => setDayId(e.target.value)}
          >
            {days.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label || d.day_date}
              </option>
            ))}
          </select>
          <input
            placeholder="Nombre prueba"
            className="border border-line bg-chalk px-3 py-2"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            required
          />
          <input
            placeholder="Altura cm"
            className="border border-line bg-chalk px-3 py-2"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
          <button type="submit" className="bg-turf px-4 py-2 text-sm text-chalk">
            Añadir
          </button>
        </form>

        <ul className="mt-6 space-y-6">
          {classes.map((c) => {
            const day = days.find((d) => d.id === c.show_day_id);
            const entries = entriesByClass[c.id] || [];
            return (
              <li key={c.id} className="border border-line bg-white/30 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-xl tracking-wide">{c.name}</p>
                    <p className="mt-1 text-sm text-muted">
                      {day?.label || day?.day_date}
                      {c.height_cm ? ` · ${c.height_cm} cm` : ""}
                      {c.is_published ? " · publicada" : " · borrador"}
                      {` · ${c.status}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="border border-line px-3 py-2 text-sm"
                      onClick={() => togglePublishClass(c.id, !c.is_published)}
                    >
                      {c.is_published ? "Despublicar" : "Publicar"}
                    </button>
                    <Link
                      href={`/app/${params.org}/shows/${show.id}/classes/${c.id}/timing`}
                      className="bg-ink px-3 py-2 text-sm text-chalk"
                    >
                      Cronómetro
                    </Link>
                  </div>
                </div>

                <ul className="mt-4 divide-y divide-line border-y border-line md:hidden">
                  {entries.map((e) => {
                    const ath = athletes.find((a) => a.id === e.athlete_id);
                    const hor = horses.find((h) => h.id === e.horse_id);
                    const club = clubs.find((cl) => cl.id === e.club_id);
                    return (
                      <li key={e.id} className="flex gap-3 py-3 text-sm">
                        <div className="w-10 shrink-0 text-center">
                          <p className="text-[10px] text-muted uppercase">Ord</p>
                          <p className="font-medium">{e.start_order}</p>
                          <p className="text-turf">{e.bib ?? "—"}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">
                            {ath ? `${ath.first_name} ${ath.last_name}` : "—"}
                          </p>
                          <p className="truncate text-muted">{hor?.name ?? "—"}</p>
                          <p className="truncate text-xs text-muted">
                            {club?.name ?? "Sin club"}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs tracking-wider text-muted uppercase">
                      <tr>
                        <th className="py-2">Ord</th>
                        <th>Dorsal</th>
                        <th>Atleta</th>
                        <th>Caballo</th>
                        <th>Club</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((e) => {
                        const ath = athletes.find((a) => a.id === e.athlete_id);
                        const hor = horses.find((h) => h.id === e.horse_id);
                        const club = clubs.find((cl) => cl.id === e.club_id);
                        return (
                          <tr key={e.id} className="table-row">
                            <td className="py-2">{e.start_order}</td>
                            <td>{e.bib ?? "—"}</td>
                            <td>
                              {ath
                                ? `${ath.first_name} ${ath.last_name}`
                                : "—"}
                            </td>
                            <td>{hor?.name ?? "—"}</td>
                            <td>{club?.name ?? "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-wide">Inscribir</h2>
        <form
          onSubmit={createEntry}
          className="mt-4 grid gap-2 md:grid-cols-2 lg:grid-cols-5"
        >
          <select
            className="border border-line bg-chalk px-3 py-2"
            value={entryClassId}
            onChange={(e) => setEntryClassId(e.target.value)}
            required
          >
            <option value="">Prueba</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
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
          <select
            className="border border-line bg-chalk px-3 py-2"
            value={horseId}
            onChange={(e) => setHorseId(e.target.value)}
            required
          >
            <option value="">Caballo</option>
            {horses.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
          <input
            placeholder="Dorsal"
            className="border border-line bg-chalk px-3 py-2"
            value={bib}
            onChange={(e) => setBib(e.target.value)}
          />
          <button type="submit" className="bg-turf px-4 py-2 text-sm text-chalk">
            Inscribir
          </button>
        </form>
      </section>
    </div>
  );
}
