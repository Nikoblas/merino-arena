"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getOrgBySlug } from "@/lib/supabase/org";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Horse } from "@/lib/types";

export default function HorsesPage() {
  const params = useParams<{ org: string }>();
  const sb = getSupabaseBrowser();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [horses, setHorses] = useState<Horse[]>([]);
  const [name, setName] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!sb) return;
    const org = await getOrgBySlug(params.org);
    if (!org) {
      setLoading(false);
      return;
    }
    setOrgId(org.id);
    const { data } = await sb
      .from("horses")
      .select("*")
      .eq("organization_id", org.id)
      .order("name");
    setHorses((data || []) as Horse[]);
    setLoading(false);
  }, [sb, params.org]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!sb || !orgId || !name.trim()) return;
    setError("");
    if (editId) {
      const { error: err } = await sb
        .from("horses")
        .update({ name: name.trim() })
        .eq("id", editId);
      if (err) {
        setError(err.message);
        return;
      }
    } else {
      const { error: err } = await sb.from("horses").insert({
        organization_id: orgId,
        name: name.trim(),
      });
      if (err) {
        setError(err.message);
        return;
      }
    }
    setName("");
    setEditId(null);
    await load();
  }

  async function remove(id: string) {
    if (!sb || !confirm("¿Eliminar caballo?")) return;
    await sb.from("horses").delete().eq("id", id);
    await load();
  }

  if (loading) return <p className="text-muted">Cargando…</p>;

  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide">Caballos</h1>
      <form onSubmit={onSubmit} className="mt-8 flex flex-wrap gap-2">
        <input
          className="min-w-[220px] flex-1 border border-line bg-chalk px-3 py-3"
          placeholder="Nombre"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <button type="submit" className="bg-ink px-5 py-3 text-sm text-chalk">
          {editId ? "Guardar" : "Añadir"}
        </button>
      </form>
      {editId ? (
        <button
          type="button"
          className="mt-2 text-sm text-muted underline"
          onClick={() => {
            setEditId(null);
            setName("");
          }}
        >
          Cancelar edición
        </button>
      ) : null}
      {error ? <p className="mt-3 text-sm text-live">{error}</p> : null}
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {horses.map((h) => (
          <li
            key={h.id}
            className="flex items-center justify-between gap-3 py-3 text-sm"
          >
            <span>{h.name}</span>
            <div className="flex gap-2">
              <button
                type="button"
                className="border border-line px-3 py-1.5 text-xs"
                onClick={() => {
                  setEditId(h.id);
                  setName(h.name);
                }}
              >
                Editar
              </button>
              <button
                type="button"
                className="border border-live/40 px-3 py-1.5 text-xs text-live"
                onClick={() => void remove(h.id)}
              >
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
