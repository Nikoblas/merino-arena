"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Role } from "@/lib/types";

type MemberRow = {
  id: string;
  role: Role;
  user_id: string;
  profiles: { full_name: string | null; email: string | null } | null;
};

const ROLES: Role[] = ["owner", "admin", "scorer"];

export default function UsersAdminPage() {
  const params = useParams<{ org: string }>();
  const router = useRouter();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [okMsg, setOkMsg] = useState("");

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("scorer");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    setError("");

    const { data: sessionData } = await sb.auth.getSession();
    const emailAddr = sessionData.session?.user.email;
    if (!isPlatformAdminEmail(emailAddr)) {
      setAllowed(false);
      setLoading(false);
      router.replace(`/app/${params.org}/shows`);
      return;
    }
    setAllowed(true);

    const { data: org } = await sb
      .from("organizations")
      .select("id")
      .eq("slug", params.org)
      .maybeSingle();
    if (!org) {
      setError("Organización no encontrada");
      setLoading(false);
      return;
    }
    setOrgId(org.id);

    const { data: mems, error: memErr } = await sb
      .from("memberships")
      .select("id, role, user_id, created_at")
      .eq("organization_id", org.id)
      .order("created_at", { ascending: true });

    if (memErr) {
      setError(memErr.message);
      setLoading(false);
      return;
    }

    const userIds = (mems || []).map((m: { user_id: string }) => m.user_id);
    const profileById = new Map<
      string,
      { full_name: string | null; email: string | null }
    >();
    if (userIds.length > 0) {
      const { data: profiles } = await sb
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds);
      for (const p of profiles || []) {
        profileById.set(p.id, {
          full_name: p.full_name,
          email: p.email,
        });
      }
    }

    setMembers(
      (mems || []).map((m: { id: string; role: Role; user_id: string }) => ({
        id: m.id,
        role: m.role,
        user_id: m.user_id,
        profiles: profileById.get(m.user_id) || null,
      })),
    );
    setLoading(false);
  }, [params.org, router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onInvite(e: FormEvent) {
    e.preventDefault();
    if (!orgId) return;
    setSaving(true);
    setError("");
    setOkMsg("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          fullName,
          password,
          organizationId: orgId,
          role,
        }),
      });
      const json = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok) throw new Error(json.error || "No se pudo crear");
      setEmail("");
      setFullName("");
      setPassword("");
      setRole("scorer");
      setOkMsg("Usuario creado y añadido a la organización.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear usuario");
    } finally {
      setSaving(false);
    }
  }

  async function changeRole(membershipId: string, next: Role) {
    setError("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ membershipId, role: next }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(json.error || "No se pudo cambiar el rol");
      return;
    }
    await load();
  }

  async function removeMember(membershipId: string) {
    if (!confirm("¿Quitar a este usuario de la organización?")) return;
    setError("");
    const res = await fetch(
      `/api/admin/users?membershipId=${encodeURIComponent(membershipId)}`,
      { method: "DELETE" },
    );
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(json.error || "No se pudo eliminar");
      return;
    }
    await load();
  }

  if (loading) {
    return <p className="text-muted">Cargando usuarios…</p>;
  }
  if (!allowed) return null;

  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide">Usuarios</h1>
      <p className="mt-2 text-muted">
        Solo el administrador de plataforma puede crear y gestionar accesos.
      </p>

      <form
        onSubmit={onInvite}
        className="mt-8 grid gap-3 border border-line bg-white/40 p-5 md:grid-cols-2"
      >
        <h2 className="font-display text-xl tracking-wide md:col-span-2">
          Nuevo usuario
        </h2>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted">
          Nombre
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </label>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted">
          Email
          <input
            type="email"
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted">
          Contraseña inicial
          <input
            type="password"
            minLength={6}
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted">
          Rol
          <select
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={saving}
          className="bg-ink px-5 py-3 text-sm font-semibold text-chalk hover:bg-turf disabled:opacity-60 md:col-span-2"
        >
          {saving ? "Creando…" : "Crear usuario"}
        </button>
      </form>

      {error ? <p className="mt-4 text-sm text-live">{error}</p> : null}
      {okMsg ? <p className="mt-4 text-sm text-turf">{okMsg}</p> : null}

      <ul className="mt-10 divide-y divide-line border-y border-line">
        {members.map((m) => (
          <li
            key={m.id}
            className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-display text-lg tracking-wide">
                {m.profiles?.full_name || "Sin nombre"}
              </p>
              <p className="mt-1 text-sm text-muted">
                {m.profiles?.email || m.user_id}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="border border-line bg-chalk px-3 py-2 text-sm outline-none focus:border-turf"
                value={m.role}
                onChange={(e) =>
                  void changeRole(m.id, e.target.value as Role)
                }
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="border border-line px-3 py-2 text-sm text-live hover:bg-chalk-dim"
                onClick={() => void removeMember(m.id)}
              >
                Quitar
              </button>
            </div>
          </li>
        ))}
      </ul>
      {members.length === 0 ? (
        <p className="mt-6 text-muted">Aún no hay miembros en esta organización.</p>
      ) : null}
    </div>
  );
}
