"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { slugify } from "@/lib/id";
import { getSupabaseBrowser, hasSupabaseEnv } from "@/lib/supabase/browser";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!fullName || !email || !orgName || !password) return;
    if (!hasSupabaseEnv()) {
      setError("Falta configurar Supabase");
      return;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    setLoading(true);
    try {
      const sb = getSupabaseBrowser();
      if (!sb) throw new Error("Supabase no disponible");

      const { data: authData, error: authError } = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (authError) throw authError;
      const userId = authData.user?.id;
      if (!userId) {
        throw new Error(
          "Revisa tu email para confirmar la cuenta, o desactiva confirmación en Supabase Auth.",
        );
      }

      const base = slugify(orgName) || "org";
      let slug = base;
      for (let i = 2; i < 50; i++) {
        const { data: existing } = await sb
          .from("organizations")
          .select("id")
          .eq("slug", slug)
          .maybeSingle();
        if (!existing) break;
        slug = `${base}-${i}`;
      }

      const { data: org, error: orgError } = await sb
        .from("organizations")
        .insert({ name: orgName.trim(), slug })
        .select("id, slug")
        .single();
      if (orgError) throw orgError;

      const { error: memError } = await sb.from("memberships").insert({
        organization_id: org.id,
        user_id: userId,
        role: "owner",
      });
      if (memError) throw memError;

      router.push(`/app/${org.slug}/shows`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-16">
      <BrandMark size="md" />
      <form
        onSubmit={onSubmit}
        className="mt-12 w-full max-w-md border border-line bg-white/50 p-8"
      >
        <h1 className="font-display text-2xl tracking-wide">Crear organización</h1>
        <p className="mt-2 text-sm text-muted">
          Multi-organizador: cada club gestiona sus concursos.
        </p>
        <label className="mt-8 block text-xs tracking-[0.2em] uppercase text-muted">
          Tu nombre
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </label>
        <label className="mt-5 block text-xs tracking-[0.2em] uppercase text-muted">
          Email
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="mt-5 block text-xs tracking-[0.2em] uppercase text-muted">
          Contraseña
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </label>
        <label className="mt-5 block text-xs tracking-[0.2em] uppercase text-muted">
          Nombre del club / organización
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            required
          />
        </label>
        {error ? <p className="mt-3 text-sm text-live">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full bg-ink py-3 text-sm font-semibold tracking-wide text-chalk hover:bg-turf disabled:opacity-60"
        >
          {loading ? "Creando…" : "Empezar"}
        </button>
        <p className="mt-6 text-center text-sm text-muted">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="text-turf underline-offset-2 hover:underline">
            Entrar
          </Link>
        </p>
      </form>
    </main>
  );
}
