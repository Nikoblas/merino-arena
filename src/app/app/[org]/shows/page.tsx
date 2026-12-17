"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useParams } from "next/navigation";
import { slugify } from "@/lib/id";
import { togglePublishShow, upsertShow, useDemoDb } from "@/lib/demo-store";

export default function ShowsPage() {
  const params = useParams<{ org: string }>();
  const db = useDemoDb();
  const org = db.organizations.find((o) => o.slug === params.org)!;
  const shows = db.shows.filter((s) => s.organization_id === org.id);
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const base = slugify(name) || "concurso";
    let slug = base;
    let n = 2;
    while (db.shows.some((s) => s.slug === slug)) {
      slug = `${base}-${n++}`;
    }
    upsertShow({
      organization_id: org.id,
      name: name.trim(),
      slug,
      venue: venue.trim() || undefined,
      starts_on: new Date().toISOString().slice(0, 10),
      is_published: false,
    });
    setName("");
    setVenue("");
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-wide">Concursos</h1>
          <p className="mt-2 text-muted">Crea, publica y gestiona días y pruebas.</p>
        </div>
      </div>

      <form
        onSubmit={onCreate}
        className="mt-8 grid gap-3 border border-line bg-white/40 p-5 md:grid-cols-[1fr_1fr_auto]"
      >
        <input
          placeholder="Nombre del concurso"
          className="border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          placeholder="Sede (opcional)"
          className="border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
        />
        <button
          type="submit"
          className="bg-ink px-5 py-3 text-sm font-semibold text-chalk hover:bg-turf"
        >
          Crear
        </button>
      </form>

      <ul className="mt-10 divide-y divide-line border-y border-line">
        {shows.map((show) => (
          <li
            key={show.id}
            className="flex flex-wrap items-center justify-between gap-3 py-4"
          >
            <div>
              <Link
                href={`/app/${params.org}/shows/${show.id}`}
                className="font-display text-xl tracking-wide hover:text-turf"
              >
                {show.name}
              </Link>
              <p className="mt-1 text-sm text-muted">
                /s/{show.slug}
                {show.is_published ? " · publicado" : " · borrador"}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="border border-line px-3 py-2 text-sm hover:bg-chalk-dim"
                onClick={() => togglePublishShow(show.id, !show.is_published)}
              >
                {show.is_published ? "Despublicar" : "Publicar"}
              </button>
              <Link
                href={`/s/${show.slug}`}
                className="border border-line px-3 py-2 text-sm hover:bg-chalk-dim"
              >
                Ver público
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
