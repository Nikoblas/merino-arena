"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Athlete, Class, Club, Entry, Horse, Show, ShowDay } from "@/lib/types";

type EntryRow = Entry & {
  athletes?: { first_name: string; last_name: string } | null;
  horses?: { name: string } | null;
  clubs?: { name: string } | null;
};

export default function ShowDetailPage() {
  const params = useParams<{ org: string; showId: string }>();
  const sb = getSupabaseBrowser();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [show, setShow] = useState<Show | null>(null);
  const [days, setDays] = useState<ShowDay[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [entries, setEntries] = useState<EntryRow[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [horses, setHorses] = useState<Horse[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);

  const [editingShow, setEditingShow] = useState(false);
  const [editName, setEditName] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editStarts, setEditStarts] = useState("");
  const [editEnds, setEditEnds] = useState("");

  const [dayDate, setDayDate] = useState(new Date().toISOString().slice(0, 10));
  const [dayLabel, setDayLabel] = useState("");
  const [className, setClassName] = useState("");
  const [height, setHeight] = useState("120");
  /** Filtro de listado: "" = todos los días */
  const [filterDayId, setFilterDayId] = useState("");
  const [filterQuery, setFilterQuery] = useState("");
  /** Día al que se añade una prueba nueva */
  const [addDayId, setAddDayId] = useState("");
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editClassName, setEditClassName] = useState("");
  const [editClassHeight, setEditClassHeight] = useState("");

  const [entryClassId, setEntryClassId] = useState("");
  const [athleteId, setAthleteId] = useState("");
  const [horseId, setHorseId] = useState("");

  const selectedAddDayId = addDayId || filterDayId || days[0]?.id || "";

  const filteredClasses = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return classes
      .filter((c) => !filterDayId || c.show_day_id === filterDayId)
      .filter((c) => {
        if (!q) return true;
        const day = days.find((d) => d.id === c.show_day_id);
        const hay = `${c.name} ${c.height_cm ?? ""} ${day?.label ?? ""} ${day?.day_date ?? ""}`;
        return hay.toLowerCase().includes(q);
      })
      .slice()
      .sort((a, b) => {
        const da = days.find((d) => d.id === a.show_day_id)?.sort_order ?? 0;
        const db = days.find((d) => d.id === b.show_day_id)?.sort_order ?? 0;
        if (da !== db) return da - db;
        return a.sort_order - b.sort_order;
      });
  }, [classes, days, filterDayId, filterQuery]);

  const load = useCallback(async () => {
    if (!sb) {
      setError("Supabase no configurado");
      setLoading(false);
      return;
    }
    setError("");
    const { data: s, error: sErr } = await sb
      .from("shows")
      .select("*")
      .eq("id", params.showId)
      .maybeSingle();
    if (sErr || !s) {
      setShow(null);
      setLoading(false);
      setError(sErr?.message || "Concurso no encontrado.");
      return;
    }
    const showRow = s as Show;
    setShow(showRow);
    setEditName(showRow.name);
    setEditVenue(showRow.venue || "");
    setEditStarts(showRow.starts_on || "");
    setEditEnds(showRow.ends_on || "");

    const [dRes, cRes, aRes, hRes, clRes] = await Promise.all([
      sb
        .from("show_days")
        .select("*")
        .eq("show_id", showRow.id)
        .order("sort_order"),
      sb
        .from("classes")
        .select("*")
        .eq("show_id", showRow.id)
        .order("sort_order"),
      sb
        .from("athletes")
        .select("*")
        .eq("organization_id", showRow.organization_id)
        .order("last_name"),
      sb
        .from("horses")
        .select("*")
        .eq("organization_id", showRow.organization_id)
        .order("name"),
      sb
        .from("clubs")
        .select("*")
        .eq("organization_id", showRow.organization_id)
        .order("name"),
    ]);

    const classRows = (cRes.data || []) as Class[];
    setDays((dRes.data || []) as ShowDay[]);
    setClasses(classRows);
    setAthletes((aRes.data || []) as Athlete[]);
    setHorses((hRes.data || []) as Horse[]);
    setClubs((clRes.data || []) as Club[]);

    const classIds = classRows.map((c) => c.id);
    if (classIds.length) {
      const { data: ents } = await sb
        .from("entries")
        .select(
          "*, athletes(first_name,last_name), horses(name), clubs(name)",
        )
        .in("class_id", classIds)
        .order("start_order");
      setEntries((ents || []) as EntryRow[]);
    } else {
      setEntries([]);
    }
    setLoading(false);
  }, [sb, params.showId]);

  useEffect(() => {
    void load();
  }, [load]);

  const entriesByClass = useMemo(() => {
    const map: Record<string, EntryRow[]> = {};
    for (const c of classes) {
      map[c.id] = entries
        .filter((e) => e.class_id === c.id)
        .sort((a, b) => a.start_order - b.start_order);
    }
    return map;
  }, [classes, entries]);

  async function saveShow(e: FormEvent) {
    e.preventDefault();
    if (!sb || !show) return;
    const { error: err } = await sb
      .from("shows")
      .update({
        name: editName.trim(),
        venue: editVenue.trim() || null,
        starts_on: editStarts || null,
        ends_on: editEnds || null,
      })
      .eq("id", show.id);
    if (err) {
      setError(err.message);
      return;
    }
    setEditingShow(false);
    await load();
  }

  async function createDay(e: FormEvent) {
    e.preventDefault();
    if (!sb || !show) return;
    const { error: err } = await sb.from("show_days").insert({
      show_id: show.id,
      day_date: dayDate,
      label: dayLabel || null,
      sort_order: days.length,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setDayLabel("");
    await load();
  }

  async function createClass(e: FormEvent) {
    e.preventDefault();
    if (!sb || !show || !selectedAddDayId || !className.trim()) return;
    const { error: err } = await sb.from("classes").insert({
      show_id: show.id,
      show_day_id: selectedAddDayId,
      name: className.trim(),
      height_cm: Number(height) || null,
      is_published: false,
      status: "scheduled",
      sort_order: classes.filter((c) => c.show_day_id === selectedAddDayId)
        .length,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setClassName("");
    if (filterDayId && filterDayId !== selectedAddDayId) {
      setFilterDayId(selectedAddDayId);
    }
    await load();
  }

  async function saveClassEdit(e: FormEvent) {
    e.preventDefault();
    if (!sb || !editingClassId) return;
    const { error: err } = await sb
      .from("classes")
      .update({
        name: editClassName.trim(),
        height_cm: editClassHeight === "" ? null : Number(editClassHeight),
      })
      .eq("id", editingClassId);
    if (err) {
      setError(err.message);
      return;
    }
    setEditingClassId(null);
    await load();
  }

  async function togglePublishClass(c: Class) {
    if (!sb) return;
    await sb
      .from("classes")
      .update({ is_published: !c.is_published })
      .eq("id", c.id);
    await load();
  }

  async function deleteClass(id: string) {
    if (!sb) return;
    if (!confirm("¿Eliminar esta prueba y sus inscripciones?")) return;
    const { error: err } = await sb.from("classes").delete().eq("id", id);
    if (err) {
      setError(err.message);
      return;
    }
    await load();
  }

  async function createEntry(e: FormEvent) {
    e.preventDefault();
    if (!sb || !entryClassId || !athleteId || !horseId) return;
    const athlete = athletes.find((a) => a.id === athleteId);
    const existing = entriesByClass[entryClassId] || [];
    const { error: err } = await sb.from("entries").insert({
      class_id: entryClassId,
      athlete_id: athleteId,
      horse_id: horseId,
      club_id: athlete?.club_id ?? null,
      start_order: existing.length + 1,
      bib: existing.length + 1,
    });
    if (err) {
      setError(err.message);
      return;
    }
    const { data: inserted } = await sb
      .from("entries")
      .select("id")
      .eq("class_id", entryClassId)
      .eq("athlete_id", athleteId)
      .eq("horse_id", horseId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (inserted?.id) {
      await sb.from("results").upsert({
        entry_id: inserted.id,
        faults: 0,
        status: "pending",
      });
    }
    await load();
  }

  async function deleteEntry(id: string) {
    if (!sb) return;
    if (!confirm("¿Quitar esta inscripción?")) return;
    await sb.from("entries").delete().eq("id", id);
    await load();
  }

  if (loading) {
    return <p className="text-muted">Cargando concurso…</p>;
  }

  if (!show) {
    return (
      <div>
        <p className="text-live">{error || "Concurso no encontrado."}</p>
        <Link
          href={`/app/${params.org}/shows`}
          className="mt-4 inline-block text-turf underline"
        >
          Volver a concursos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs tracking-[0.25em] uppercase text-muted">
            Concurso
          </p>
          {!editingShow ? (
            <>
              <h1 className="font-display mt-2 text-3xl tracking-wide">
                {show.name}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {[show.venue, show.starts_on, `/s/${show.slug}`]
                  .filter(Boolean)
                  .join(" · ")}
                {show.is_published ? " · publicado" : " · borrador"}
              </p>
            </>
          ) : (
            <form onSubmit={saveShow} className="mt-3 grid max-w-xl gap-2">
              <input
                className="border border-line bg-chalk px-3 py-2"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
              <input
                className="border border-line bg-chalk px-3 py-2"
                placeholder="Sede"
                value={editVenue}
                onChange={(e) => setEditVenue(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  className="border border-line bg-chalk px-3 py-2"
                  value={editStarts}
                  onChange={(e) => setEditStarts(e.target.value)}
                />
                <input
                  type="date"
                  className="border border-line bg-chalk px-3 py-2"
                  value={editEnds}
                  onChange={(e) => setEditEnds(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="bg-ink px-4 py-2 text-sm text-chalk"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  className="border border-line px-4 py-2 text-sm"
                  onClick={() => setEditingShow(false)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {!editingShow ? (
            <button
              type="button"
              className="border border-line px-4 py-2 text-sm hover:bg-chalk-dim"
              onClick={() => setEditingShow(true)}
            >
              Editar datos
            </button>
          ) : null}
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

      {error ? <p className="text-sm text-live">{error}</p> : null}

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
          {days.length === 0 ? (
            <li className="py-3 text-sm text-muted">Aún no hay días.</li>
          ) : null}
        </ul>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl tracking-wide">Pruebas</h2>
          <p className="text-sm text-muted">
            {filteredClasses.length}
            {filteredClasses.length !== classes.length
              ? ` de ${classes.length}`
              : ""}{" "}
            pruebas
          </p>
        </div>

        <div className="mt-4 grid gap-2 border border-line bg-chalk-dim/30 p-3 md:grid-cols-[1fr_1fr]">
          <label className="block text-xs tracking-[0.18em] uppercase text-muted">
            Filtrar por día
            <select
              className="mt-1 w-full border border-line bg-chalk px-3 py-2 text-sm text-ink normal-case tracking-normal"
              value={filterDayId}
              onChange={(e) => setFilterDayId(e.target.value)}
            >
              <option value="">Todos los días</option>
              {days.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label || d.day_date}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs tracking-[0.18em] uppercase text-muted">
            Buscar
            <input
              className="mt-1 w-full border border-line bg-chalk px-3 py-2 text-sm text-ink normal-case tracking-normal"
              placeholder="Nombre, altura…"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
            />
          </label>
        </div>

        <form
          onSubmit={createClass}
          className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_120px_auto]"
        >
          <select
            className="border border-line bg-chalk px-3 py-2"
            value={selectedAddDayId}
            onChange={(e) => setAddDayId(e.target.value)}
            required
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
          {filteredClasses.map((c) => {
              const day = days.find((d) => d.id === c.show_day_id);
              const classEntries = entriesByClass[c.id] || [];
              const editing = editingClassId === c.id;
              return (
                <li key={c.id} className="border border-line bg-white/30 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {editing ? (
                        <form
                          onSubmit={saveClassEdit}
                          className="grid max-w-lg gap-2"
                        >
                          <input
                            className="border border-line bg-chalk px-3 py-2"
                            value={editClassName}
                            onChange={(e) => setEditClassName(e.target.value)}
                            required
                          />
                          <input
                            className="border border-line bg-chalk px-3 py-2"
                            placeholder="Altura cm"
                            value={editClassHeight}
                            onChange={(e) => setEditClassHeight(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="bg-ink px-3 py-2 text-sm text-chalk"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              className="border border-line px-3 py-2 text-sm"
                              onClick={() => setEditingClassId(null)}
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <p className="font-display text-xl tracking-wide">
                            {c.name}
                          </p>
                          <p className="mt-1 text-sm text-muted">
                            {day?.label || day?.day_date}
                            {c.height_cm != null
                              ? ` · ${c.height_cm === 0 ? "Cruzadas" : `${c.height_cm} cm`}`
                              : ""}
                            {c.is_published ? " · publicada" : " · borrador"}
                            {` · ${c.status}`}
                            {` · ${classEntries.length} salidas`}
                          </p>
                        </>
                      )}
                    </div>
                    {!editing ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="border border-line px-3 py-2 text-sm"
                          onClick={() => {
                            setEditingClassId(c.id);
                            setEditClassName(c.name);
                            setEditClassHeight(
                              c.height_cm != null ? String(c.height_cm) : "",
                            );
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="border border-line px-3 py-2 text-sm"
                          onClick={() => void togglePublishClass(c)}
                        >
                          {c.is_published ? "Ocultar" : "Publicar"}
                        </button>
                        <Link
                          href={`/app/${params.org}/shows/${show.id}/classes/${c.id}/timing`}
                          className="bg-ink px-3 py-2 text-sm text-chalk"
                        >
                          Cronómetro
                        </Link>
                        <button
                          type="button"
                          className="border border-live/40 px-3 py-2 text-sm text-live"
                          onClick={() => void deleteClass(c.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-sm">
                      <thead className="text-xs tracking-wider text-muted uppercase">
                        <tr>
                          <th className="py-2">Ord</th>
                          <th>Dorsal</th>
                          <th>Jinete</th>
                          <th>Caballo</th>
                          <th>Club</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {classEntries.map((e) => (
                          <tr key={e.id} className="table-row">
                            <td className="py-2">{e.start_order}</td>
                            <td>{e.bib ?? "—"}</td>
                            <td>
                              {e.athletes
                                ? `${e.athletes.first_name} ${e.athletes.last_name}`
                                : "—"}
                            </td>
                            <td>{e.horses?.name ?? "—"}</td>
                            <td>{e.clubs?.name ?? "—"}</td>
                            <td className="text-right">
                              <button
                                type="button"
                                className="text-xs text-live underline"
                                onClick={() => void deleteEntry(e.id)}
                              >
                                Quitar
                              </button>
                            </td>
                          </tr>
                        ))}
                        {classEntries.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-3 text-sm text-muted"
                            >
                              Sin inscripciones
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                </li>
              );
            })}
          {classes.length === 0 ? (
            <li className="border border-line px-5 py-8 text-muted">
              No hay pruebas. Añade un día y luego una prueba.
            </li>
          ) : filteredClasses.length === 0 ? (
            <li className="border border-line px-5 py-8 text-muted">
              Ninguna prueba coincide con el filtro. Prueba “Todos los días” o
              limpia la búsqueda.
            </li>
          ) : null}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-wide">Inscribir</h2>
        <form
          onSubmit={createEntry}
          className="mt-4 grid gap-2 md:grid-cols-2 lg:grid-cols-4"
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
            <option value="">Jinete</option>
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
          <button type="submit" className="bg-turf px-4 py-2 text-sm text-chalk">
            Inscribir
          </button>
        </form>
        {athletes.length === 0 || horses.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            Primero crea jinetes y caballos en el menú superior.
          </p>
        ) : null}
      </section>
    </div>
  );
}
