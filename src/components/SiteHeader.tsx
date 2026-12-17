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
      className={`absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 md:px-10 ${
        isLight ? "text-chalk" : "text-ink"
      }`}
    >
      <BrandMark tone={tone} size="sm" />
      <nav className="flex items-center gap-5 text-sm tracking-wide">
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
              ? "border border-chalk/40 px-4 py-2 text-chalk hover:bg-chalk/10"
              : "border border-ink/15 bg-ink px-4 py-2 text-chalk hover:bg-turf"
          }
        >
          Entrar
        </Link>
      </nav>
    </header>
  );
}
