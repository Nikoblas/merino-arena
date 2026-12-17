"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { getSupabaseBrowser, hasSupabaseEnv } from "@/lib/supabase/browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const supabaseMode = hasSupabaseEnv();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (!email.trim() || !password) {
        setError("Introduce email y contraseña");
        return;
      }
      if (!supabaseMode) {
        setError("Falta configurar Supabase en .env.local");
        return;
      }
      const sb = getSupabaseBrowser();
      if (!sb) throw new Error("Supabase no disponible");
      const { error: authError } = await sb.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) throw authError;
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo entrar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-16">
      <BrandMark size="md" />
      <form
        onSubmit={onSubmit}
        className="mt-12 w-full max-w-md border border-line bg-white/50 p-5 sm:p-8"
      >
        <h1 className="font-display text-2xl tracking-wide">Entrar</h1>
        <p className="mt-2 text-sm text-muted">
          Acceso organizadores · Merino Arena
        </p>
        <label className="mt-8 block text-xs tracking-[0.2em] uppercase text-muted">
          Email
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="mt-5 block text-xs tracking-[0.2em] uppercase text-muted">
          Contraseña
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error ? <p className="mt-3 text-sm text-live">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full bg-ink py-3 text-sm font-semibold tracking-wide text-chalk hover:bg-turf disabled:opacity-60"
        >
          {loading ? "Entrando…" : "Continuar"}
        </button>
        <p className="mt-6 text-center text-sm text-muted">
          ¿Nuevo?{" "}
          <Link href="/signup" className="text-turf underline-offset-2 hover:underline">
            Crear organización
          </Link>
        </p>
      </form>
    </main>
  );
}
