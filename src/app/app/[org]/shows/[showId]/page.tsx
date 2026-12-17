"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Class, Entry, Show, ShowDay } from "@/lib/types";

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
  const [editClassDayId, setEditClassDayId] = useState("");
  const [editClassTime, setEditClassTime] = useState("");
  const [addTime, setAddTime] = useState("");
  const [scheduleStart, setScheduleStart] = useState("09:00");
  const [scheduleInterval, setScheduleInterval] = useState("30");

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
        const dbOrd = days.find((d) => d.id === b.show_day_id)?.sort_order ?? 0;
        if (da !== dbOrd) return da - dbOrd;
        return a.sort_order - b.sort_order;
      });
  }, [classes, days, filterDayId, filterQuery]);

  function toLocalInput(iso?: string | null) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatClassTime(iso?: string | null) {
    if (!iso) return null;
    try {
      return new Date(iso).toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return null;
    }
  }

  function buildScheduledAt(dayId: string, timeOrLocal: string) {
    if (!timeOrLocal) return null;
    if (timeOrLocal.includes("T")) {
      const d = new Date(timeOrLocal);
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    }
    const day = days.find((d) => d.id === dayId);
    if (!day?.day_date) return null;
    const d = new Date(`${day.day_date}T${timeOrLocal}:00`);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }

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

    const [dRes, cRes] = await Promise.all([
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
    ]);

    const classRows = (cRes.data || []) as Class[];
    setDays((dRes.data || []) as ShowDay[]);
    setClasses(classRows);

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
      scheduled_at: buildScheduledAt(selectedAddDayId, addTime),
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
    setAddTime("");
    if (filterDayId && filterDayId !== selectedAddDayId) {
      setFilterDayId(selectedAddDayId);
    }
    await load();
  }

  async function saveClassEdit(e: FormEvent) {
    e.preventDefault();
    if (!sb || !editingClassId) return;
    const dayForTime = editClassDayId || selectedAddDayId;
    const { error: err } = await sb
      .from("classes")
      .update({
        name: editClassName.trim(),
        height_cm: editClassHeight === "" ? null : Number(editClassHeight),
        show_day_id: dayForTime || undefined,
        scheduled_at: editClassTime
          ? new Date(editClassTime).toISOString()
          : null,
      })
      .eq("id", editingClassId);
    if (err) {
      setError(err.message);
      return;
    }
    setEditingClassId(null);
    await load();
  }

  async function moveClass(classId: string, direction: -1 | 1) {
    if (!sb) return;
    const current = classes.find((c) => c.id === classId);
    if (!current) return;
    const siblings = classes
      .filter((c) => c.show_day_id === current.show_day_id)
      .sort((a, b) => a.sort_order - b.sort_order);
    const idx = siblings.findIndex((c) => c.id === classId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return;
    const a = siblings[idx];
    const b = siblings[swapIdx];
    const { error: e1 } = await sb
      .from("classes")
      .update({ sort_order: b.sort_order })
      .eq("id", a.id);
    const { error: e2 } = await sb
      .from("classes")
      .update({ sort_order: a.sort_order })
      .eq("id", b.id);
    if (e1 || e2) {
      setError(e1?.message || e2?.message || "No se pudo reordenar");
      return;
    }
    await load();
  }

  async function applyDaySchedule() {
    if (!sb) return;
    const dayId = filterDayId || selectedAddDayId;
    if (!dayId) {
      setError("Elige un día en el filtro para generar horarios.");
      return;
    }
    const day = days.find((d) => d.id === dayId);
    if (!day?.day_date) return;
    const interval = Math.max(1, Number(scheduleInterval) || 30);
    const [hh, mm] = scheduleStart.split(":").map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) {
      setError("Hora de inicio no válida");
      return;
    }
    const ordered = classes
      .filter((c) => c.show_day_id === dayId)
      .sort((a, b) => a.sort_order - b.sort_order);
    if (ordered.length === 0) return;
    if (
      !confirm(
        `¿Asignar horarios a ${ordered.length} pruebas del ${day.label || day.day_date} desde ${scheduleStart} cada ${interval} min?`,
      )
    ) {
      return;
    }
    let cursor = new Date(`${day.day_date}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00`);
    for (let i = 0; i < ordered.length; i++) {
      const { error: err } = await sb
        .from("classes")
        .update({
          scheduled_at: cursor.toISOString(),
          sort_order: i,
        })
        .eq("id", ordered[i].id);
      if (err) {
        setError(err.message);
        return;
      }
      cursor = new Date(cursor.getTime() + interval * 60_000);
    }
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
          <h1 className="font-display text-3xl tracking-wide">Pruebas</h1>
          {!editingShow ? (
            <p className="mt-2 text-sm text-muted">
              {[show.venue, show.starts_on, `/s/${show.slug}`]
                .filter(Boolean)
                .join(" · ")}
              {show.is_published ? " · publicado" : " · borrador"}
            </p>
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

        <div className="mt-4 grid gap-2 border border-line bg-chalk-dim/30 p-3 md:grid-cols-[1fr_1fr_auto_auto_auto]">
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
          <label className="block text-xs tracking-[0.18em] uppercase text-muted">
            Inicio
            <input
              type="time"
              className="mt-1 w-full border border-line bg-chalk px-3 py-2 text-sm text-ink normal-case tracking-normal"
              value={scheduleStart}
              onChange={(e) => setScheduleStart(e.target.value)}
            />
          </label>
          <label className="block text-xs tracking-[0.18em] uppercase text-muted">
            Intervalo
            <input
              type="number"
              min={1}
              className="mt-1 w-full border border-line bg-chalk px-3 py-2 text-sm text-ink normal-case tracking-normal"
              value={scheduleInterval}
              onChange={(e) => setScheduleInterval(e.target.value)}
              title="Minutos entre pruebas"
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              className="w-full border border-line bg-ink px-3 py-2 text-sm text-chalk hover:bg-turf"
              onClick={() => void applyDaySchedule()}
              title="Requiere un día seleccionado en el filtro"
            >
              Generar horarios
            </button>
          </div>
        </div>

        <form
          onSubmit={createClass}
          className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_100px_110px_auto]"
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
          <input
            type="time"
            className="border border-line bg-chalk px-3 py-2"
            value={addTime}
            onChange={(e) => setAddTime(e.target.value)}
            title="Hora de inicio"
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
                          className="grid max-w-xl gap-2 md:grid-cols-2"
                        >
                          <input
                            className="border border-line bg-chalk px-3 py-2 md:col-span-2"
                            value={editClassName}
                            onChange={(e) => setEditClassName(e.target.value)}
                            required
                          />
                          <select
                            className="border border-line bg-chalk px-3 py-2"
                            value={editClassDayId}
                            onChange={(e) => setEditClassDayId(e.target.value)}
                          >
                            {days.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.label || d.day_date}
                              </option>
                            ))}
                          </select>
                          <input
                            type="datetime-local"
                            className="border border-line bg-chalk px-3 py-2"
                            value={editClassTime}
                            onChange={(e) => setEditClassTime(e.target.value)}
                          />
                          <input
                            className="border border-line bg-chalk px-3 py-2"
                            placeholder="Altura cm"
                            value={editClassHeight}
                            onChange={(e) => setEditClassHeight(e.target.value)}
                          />
                          <div className="flex gap-2 md:col-span-2">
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
                            {formatClassTime(c.scheduled_at)
                              ? ` · ${formatClassTime(c.scheduled_at)}`
                              : " · sin hora"}
                            {c.height_cm != null
                              ? ` · ${c.height_cm === 0 ? "Cruzadas" : `${c.height_cm} cm`}`
                              : ""}
                            {c.is_published ? " · publicada" : " · borrador"}
                            {` · ${classEntries.length} salidas`}
                          </p>
                        </>
                      )}
                    </div>
                    {!editing ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="border border-line px-2 py-2 text-sm"
                          title="Subir"
                          onClick={() => void moveClass(c.id, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="border border-line px-2 py-2 text-sm"
                          title="Bajar"
                          onClick={() => void moveClass(c.id, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="border border-line px-3 py-2 text-sm"
                          onClick={() => {
                            setEditingClassId(c.id);
                            setEditClassName(c.name);
                            setEditClassHeight(
                              c.height_cm != null ? String(c.height_cm) : "",
                            );
                            setEditClassDayId(c.show_day_id);
                            setEditClassTime(toLocalInput(c.scheduled_at));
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
                          href={`/app/${params.org}/shows/${show.id}/ordenes`}
                          className="border border-line px-3 py-2 text-sm hover:bg-chalk-dim"
                        >
                          Órdenes
                        </Link>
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

                  <p className="mt-4 text-sm text-muted">
                    {classEntries.length === 0
                      ? "Sin inscripciones · "
                      : `${classEntries.length} inscritos · `}
                    <Link
                      href={`/app/${params.org}/shows/${show.id}/inscripciones`}
                      className="text-turf underline"
                    >
                      Gestionar en Inscripciones
                    </Link>
                  </p>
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
    </div>
  );
}
