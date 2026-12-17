"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { demoLogin } from "@/lib/demo-store";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("demo@equipomerino.com");
  const [error, setError] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Introduce un email");
      return;
    }
    demoLogin(email.trim());
    router.push("/app");
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-16">
      <BrandMark size="md" />
      <form
        onSubmit={onSubmit}
        className="mt-12 w-full max-w-md border border-line bg-white/50 p-8"
      >
        <h1 className="font-display text-2xl tracking-wide">Entrar</h1>
        <p className="mt-2 text-sm text-muted">
          Modo demo local. Con Supabase usarás auth real.
        </p>
        <label className="mt-8 block text-xs tracking-[0.2em] uppercase text-muted">
          Email
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        {error ? <p className="mt-3 text-sm text-live">{error}</p> : null}
        <button
          type="submit"
          className="mt-8 w-full bg-ink py-3 text-sm font-semibold tracking-wide text-chalk hover:bg-turf"
        >
          Continuar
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
