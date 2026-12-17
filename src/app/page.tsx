import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { BrandMark } from "@/components/BrandMark";
import { HomeShows } from "@/components/HomeShows";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="relative min-h-[58svh] overflow-hidden bg-ink text-chalk md:min-h-[64svh]">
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
        <div className="relative z-10 flex min-h-[58svh] flex-col justify-end px-5 pb-12 pt-24 md:min-h-[64svh] md:px-10 md:pb-14">
          <div className="brand-enter max-w-3xl">
            <BrandMark href={null} tone="light" size="lg" />
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-chalk/85 md:text-xl">
              Concursos en vivo. Listas, tiempos y resultados en un solo sitio.
            </p>
            <div className="mt-8">
              <Link
                href="/#concursos"
                className="inline-block bg-brass px-6 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-brass-dim"
              >
                Ver concursos
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="concursos" className="px-5 py-10 md:px-10 md:py-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="font-display text-3xl tracking-wide md:text-4xl">
            Concursos
          </h2>
          <p className="mt-2 max-w-xl text-muted">
            Listas de salida y resultados en directo. Sin login.
          </p>
          <div className="mt-8">
            <HomeShows />
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-line px-5 py-6 md:px-10">
        <div className="mx-auto max-w-5xl">
          <BrandMark size="sm" />
        </div>
      </footer>
    </div>
  );
}
