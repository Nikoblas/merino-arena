"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { slugify } from "@/lib/id";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Show } from "@/lib/types";

export default function ShowsPage() {
  const params = useParams<{ org: string }>();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [shows, setShows] = useState<Show[]>([]);
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    const { data: org } = await sb
      .from("organizations")
      .select("id")
      .eq("slug", params.org)
      .single();
    if (!org) return;
    setOrgId(org.id);
    const { data } = await sb
      .from("shows")
      .select("*")
      .eq("organization_id", org.id)
      .order("starts_on", { ascending: false });
    setShows((data || []) as Show[]);
    setLoading(false);
  }, [params.org]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!orgId || !name.trim()) return;
    const sb = getSupabaseBrowser();
    if (!sb) return;
    setError("");
    const base = slugify(name) || "concurso";
    let slug = base;
    for (let i = 2; i < 40; i++) {
      const { data: existing } = await sb
        .from("shows")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (!existing) break;
      slug = `${base}-${i}`;
    }
    const { error: insertError } = await sb.from("shows").insert({
      organization_id: orgId,
      name: name.trim(),
      slug,
      venue: venue.trim() || null,
      starts_on: new Date().toISOString().slice(0, 10),
      is_published: false,
    });
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setName("");
    setVenue("");
    await load();
  }

  async function togglePublish(show: Show) {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    await sb
      .from("shows")
      .update({ is_published: !show.is_published })
      .eq("id", show.id);
    await load();
  }

  if (loading) return <p className="text-muted">Cargando concursos…</p>;

  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide">Concursos</h1>
      <p className="mt-2 text-muted">Crea, publica y gestiona días y pruebas.</p>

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
      {error ? <p className="mt-3 text-sm text-live">{error}</p> : null}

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
                onClick={() => void togglePublish(show)}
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
