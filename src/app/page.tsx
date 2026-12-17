import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { BrandMark } from "@/components/BrandMark";
import { HomeShows } from "@/components/HomeShows";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="relative min-h-[100svh] overflow-hidden bg-ink text-chalk">
        <Image
          src="/brand/hero-arena.jpg"
          alt=""
          fill
          priority
          className="object-cover object-center opacity-70"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25" />
        <SiteHeader tone="light" />
        <div className="relative z-10 flex min-h-[100svh] flex-col justify-end px-5 pb-16 pt-28 md:px-10 md:pb-20">
          <div className="brand-enter max-w-3xl">
            <BrandMark href={null} tone="light" size="lg" showTag />
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-chalk/85 md:text-xl">
              Concursos en vivo. Listas, tiempos y balance en un solo sitio.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/#concursos"
                className="bg-brass px-6 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-brass-dim"
              >
                Ver concursos
              </Link>
              <Link
                href="/signup"
                className="border border-chalk/35 px-6 py-3 text-sm tracking-wide text-chalk hover:bg-chalk/10"
              >
                Crear organización
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="concursos" className="px-5 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-medium tracking-[0.28em] uppercase text-muted">
            Público
          </p>
          <h2 className="font-display mt-3 text-3xl tracking-wide md:text-4xl">
            Concursos publicados
          </h2>
          <p className="mt-3 max-w-xl text-muted">
            Listas de salida y resultados en directo. Sin login.
          </p>
          <div className="mt-10">
            <HomeShows />
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-line px-5 py-8 md:px-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 text-sm text-muted md:flex-row md:items-center md:justify-between">
          <BrandMark size="sm" />
          <p>Equipo Merino · Merino Arena</p>
        </div>
      </footer>
    </div>
  );
}
