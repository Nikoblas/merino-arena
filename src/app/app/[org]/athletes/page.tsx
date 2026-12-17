"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getOrgBySlug } from "@/lib/supabase/org";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Athlete, Club } from "@/lib/types";

export default function AthletesPage() {
  const params = useParams<{ org: string }>();
  const sb = getSupabaseBrowser();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [license, setLicense] = useState("");
  const [clubId, setClubId] = useState("");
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
    const [aRes, cRes] = await Promise.all([
      sb
        .from("athletes")
        .select("*")
        .eq("organization_id", org.id)
        .order("last_name"),
      sb
        .from("clubs")
        .select("*")
        .eq("organization_id", org.id)
        .order("name"),
    ]);
    setAthletes((aRes.data || []) as Athlete[]);
    setClubs((cRes.data || []) as Club[]);
    setLoading(false);
  }, [sb, params.org]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!sb || !orgId) return;
    setError("");
    if (editId) {
      const { error: err } = await sb
        .from("athletes")
        .update({
          first_name: first.trim(),
          last_name: last.trim(),
          license: license.trim() || null,
          club_id: clubId || null,
        })
        .eq("id", editId);
      if (err) {
        setError(err.message);
        return;
      }
    } else {
      const { error: err } = await sb.from("athletes").insert({
        organization_id: orgId,
        club_id: clubId || null,
        first_name: first.trim(),
        last_name: last.trim(),
        license: license.trim() || null,
      });
      if (err) {
        setError(err.message);
        return;
      }
    }
    setFirst("");
    setLast("");
    setLicense("");
    setClubId("");
    setEditId(null);
    await load();
  }

  async function remove(id: string) {
    if (!sb || !confirm("¿Eliminar jinete?")) return;
    await sb.from("athletes").delete().eq("id", id);
    await load();
  }

  if (loading) return <p className="text-muted">Cargando…</p>;

  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide">Jinetes</h1>
      <form
        onSubmit={onSubmit}
        className="mt-8 grid gap-2 md:grid-cols-[1fr_1fr_1fr_1fr_auto]"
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
        <input
          className="border border-line bg-chalk px-3 py-3"
          placeholder="Licencia"
          value={license}
          onChange={(e) => setLicense(e.target.value)}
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
          {editId ? "Guardar" : "Añadir"}
        </button>
      </form>
      {editId ? (
        <button
          type="button"
          className="mt-2 text-sm text-muted underline"
          onClick={() => {
            setEditId(null);
            setFirst("");
            setLast("");
            setLicense("");
            setClubId("");
          }}
        >
          Cancelar edición
        </button>
      ) : null}
      {error ? <p className="mt-3 text-sm text-live">{error}</p> : null}
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {athletes.map((a) => {
          const club = clubs.find((c) => c.id === a.club_id);
          return (
            <li
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {a.first_name} {a.last_name}
                </p>
                <p className="text-muted">
                  {[a.license, club?.name].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="border border-line px-3 py-1.5 text-xs"
                  onClick={() => {
                    setEditId(a.id);
                    setFirst(a.first_name);
                    setLast(a.last_name);
                    setLicense(a.license || "");
                    setClubId(a.club_id || "");
                  }}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="border border-live/40 px-3 py-1.5 text-xs text-live"
                  onClick={() => void remove(a.id)}
                >
                  Eliminar
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
