import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function SiteHeader({
  tone = "dark",
}: {
  tone?: "light" | "dark";
}) {
  const isLight = tone === "light";
  return (
    <header
      className={`absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 py-4 sm:px-5 sm:py-5 md:px-10 ${
        isLight ? "text-chalk" : "text-ink"
      }`}
    >
      <BrandMark tone={tone} size="sm" />
      <nav className="flex shrink-0 items-center gap-3 text-sm tracking-wide sm:gap-5">
        <Link
          href="/#concursos"
          className={isLight ? "text-chalk/85 hover:text-chalk" : "text-muted hover:text-ink"}
        >
          Concursos
        </Link>
        <Link
          href="/login"
          className={
            isLight
              ? "border border-chalk/40 px-3 py-2 text-chalk hover:bg-chalk/10 sm:px-4"
              : "border border-ink/15 bg-ink px-3 py-2 text-chalk hover:bg-turf sm:px-4"
          }
        >
          Entrar
        </Link>
      </nav>
    </header>
  );
}
