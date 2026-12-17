"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { demoSignup } from "@/lib/demo-store";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [orgName, setOrgName] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fullName || !email || !orgName) return;
    const { org } = demoSignup(email, fullName, orgName);
    router.push(`/app/${org.slug}/shows`);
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
          Nombre del club / organización
          <input
            className="mt-2 w-full border border-line bg-chalk px-3 py-3 outline-none focus:border-turf"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            required
          />
        </label>
        <button
          type="submit"
          className="mt-8 w-full bg-ink py-3 text-sm font-semibold tracking-wide text-chalk hover:bg-turf"
        >
          Empezar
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
