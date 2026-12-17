import Link from "next/link";

type Props = {
  href?: string | null;
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showTag?: boolean;
};

const sizes = {
  sm: { mark: 28, title: "text-lg", gap: "gap-2" },
  md: { mark: 40, title: "text-2xl", gap: "gap-3" },
  lg: { mark: 56, title: "text-3xl sm:text-4xl md:text-5xl", gap: "gap-3 sm:gap-4" },
};

export function BrandMark({
  href = "/",
  tone = "dark",
  size = "md",
  showTag = false,
}: Props) {
  const s = sizes[size];
  const color = tone === "light" ? "text-chalk" : "text-ink";
  const content = (
    <span className={`inline-flex items-center ${s.gap} ${color}`}>
      <svg
        width={s.mark}
        height={s.mark}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden
        className="shrink-0"
      >
        <path
          d="M8 44c0-14 10.5-26 24-26s24 12 24 26"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M20 44V22M44 44V22"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M20 22L32 34L44 22"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="48" r="2.5" fill="currentColor" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`font-display tracking-[0.08em] ${s.title}`}>
          MERINO
        </span>
        <span className="mt-1 text-[0.65em] font-medium tracking-[0.42em] uppercase opacity-80">
          Arena
        </span>
        {showTag ? (
          <span className="mt-2 text-[10px] tracking-[0.2em] uppercase text-brass">
            Equipo Merino
          </span>
        ) : null}
      </span>
    </span>
  );

  if (href == null) return content;
  return (
    <Link href={href} className="no-underline hover:opacity-90 transition-opacity">
      {content}
    </Link>
  );
}
