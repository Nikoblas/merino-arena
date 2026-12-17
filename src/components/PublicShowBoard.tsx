"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LiveBadge } from "./LiveBadge";

export type PubDay = {
  id: string;
  day_date: string;
  label?: string | null;
  sort_order: number;
};

export type PubClass = {
  id: string;
  show_day_id: string;
  name: string;
  height_cm?: number | null;
  scheduled_at?: string | null;
  status: string;
  sort_order: number;
};

export type PubMessage = {
  id: string;
  title: string;
  body?: string | null;
  kind: string;
  sort_order: number;
  published_at: string;
};

export type PubAthlete = {
  id: string;
  first_name: string;
  last_name: string;
  club_name?: string | null;
};

export type PubHorse = {
  id: string;
  name: string;
};

export type PubClub = {
  id: string;
  name: string;
};

type Tab = "pruebas" | "atletas" | "caballos" | "clubes" | "mensajes";

const TABS: { id: Tab; label: string }[] = [
  { id: "pruebas", label: "Pruebas" },
  { id: "atletas", label: "Atletas" },
  { id: "caballos", label: "Caballos" },
  { id: "clubes", label: "Clubes" },
  { id: "mensajes", label: "Mensajes" },
];

function kindIcon(kind: string) {
  switch (kind) {
    case "doc":
      return "📄";
    case "alert":
      return "🚨";
    case "notice":
      return "📢";
    case "contact":
      return "📞";
    default:
      return "ℹ️";
  }
}

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString("es-ES", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function formatTime(iso?: string | null) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return null;
  }
}

export function PublicShowBoard({
  slug,
  days,
  classes,
  messages,
  athletes,
  horses,
  clubs,
}: {
  slug: string;
  days: PubDay[];
  classes: PubClass[];
  messages: PubMessage[];
  athletes: PubAthlete[];
  horses: PubHorse[];
  clubs: PubClub[];
}) {
  const [tab, setTab] = useState<Tab>("pruebas");
  const [q, setQ] = useState("");

  const query = q.trim().toLowerCase();

  const filteredClasses = useMemo(() => {
    if (!query) return classes;
    return classes.filter((c) => c.name.toLowerCase().includes(query));
  }, [classes, query]);

  const filteredAthletes = useMemo(() => {
    if (!query) return athletes;
    return athletes.filter((a) =>
      `${a.first_name} ${a.last_name} ${a.club_name ?? ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [athletes, query]);

  const filteredHorses = useMemo(() => {
    if (!query) return horses;
    return horses.filter((h) => h.name.toLowerCase().includes(query));
  }, [horses, query]);

  const filteredClubs = useMemo(() => {
    if (!query) return clubs;
    return clubs.filter((c) => c.name.toLowerCase().includes(query));
  }, [clubs, query]);

  const filteredMessages = useMemo(() => {
    if (!query) return messages;
    return messages.filter((m) =>
      `${m.title} ${m.body ?? ""}`.toLowerCase().includes(query),
    );
  }, [messages, query]);

  const searchPlaceholder =
    tab === "pruebas"
      ? "Buscar prueba…"
      : tab === "atletas"
        ? "Buscar atleta…"
        : tab === "caballos"
          ? "Buscar caballo…"
          : tab === "clubes"
            ? "Buscar club…"
            : "Buscar mensaje…";

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto border-b border-line pb-px">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setQ("");
              }}
              className={`shrink-0 px-3 py-2.5 text-sm tracking-wide transition-colors ${
                active
                  ? "border-b-2 border-turf text-ink"
                  : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
              {t.id === "mensajes" && messages.length > 0 ? (
                <span className="ml-2 text-xs text-brass">{messages.length}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full border border-line bg-white/60 px-4 py-3 text-sm outline-none focus:border-turf"
        />
      </div>

      <div className="mt-6">
        {tab === "pruebas" ? (
          <ClassesTab
            slug={slug}
            days={days}
            classes={filteredClasses}
          />
        ) : null}

        {tab === "atletas" ? (
          <SearchList
            empty="No hay atletas inscritos (o no coinciden)."
            items={filteredAthletes.map((a) => ({
              id: a.id,
              title: `${a.first_name} ${a.last_name}`,
              subtitle: a.club_name || undefined,
            }))}
          />
        ) : null}

        {tab === "caballos" ? (
          <SearchList
            empty="No hay caballos inscritos (o no coinciden)."
            items={filteredHorses.map((h) => ({
              id: h.id,
              title: h.name,
            }))}
          />
        ) : null}

        {tab === "clubes" ? (
          <SearchList
            empty="No hay clubes (o no coinciden)."
            items={filteredClubs.map((c) => ({
              id: c.id,
              title: c.name,
            }))}
          />
        ) : null}

        {tab === "mensajes" ? (
          <MessagesTab messages={filteredMessages} />
        ) : null}
      </div>
    </div>
  );
}

function ClassesTab({
  slug,
  days,
  classes,
}: {
  slug: string;
  days: PubDay[];
  classes: PubClass[];
}) {
  if (classes.length === 0) {
    return <p className="text-muted">No hay pruebas publicadas.</p>;
  }

  return (
    <div className="space-y-10">
      {days.map((day) => {
        const dayClasses = classes
          .filter((c) => c.show_day_id === day.id)
          .sort((a, b) => a.sort_order - b.sort_order);
        if (dayClasses.length === 0) return null;
        return (
          <section key={day.id}>
            <h2 className="text-xs font-medium tracking-[0.28em] uppercase text-muted">
              {day.label || day.day_date}
            </h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {dayClasses.map((c) => {
                const time = formatTime(c.scheduled_at);
                return (
                  <li key={c.id}>
                    <Link
                      href={`/s/${slug}/c/${c.id}`}
                      className="table-row flex items-center justify-between gap-3 py-4"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-lg tracking-wide md:text-xl">
                          {c.name}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          {[
                            time,
                            c.height_cm ? `${c.height_cm} cm` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Prueba"}
                        </p>
                      </div>
                      {c.status === "live" ? <LiveBadge /> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function SearchList({
  items,
  empty,
}: {
  items: { id: string; title: string; subtitle?: string }[];
  empty: string;
}) {
  if (items.length === 0) {
    return <p className="text-muted">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <li key={item.id} className="table-row py-3.5">
          <p className="text-sm font-medium md:text-base">{item.title}</p>
          {item.subtitle ? (
            <p className="mt-0.5 text-sm text-muted">{item.subtitle}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function MessagesTab({ messages }: { messages: PubMessage[] }) {
  if (messages.length === 0) {
    return <p className="text-muted">No hay mensajes publicados.</p>;
  }
  return (
    <ul className="space-y-3">
      {messages.map((m) => (
        <li
          key={m.id}
          className={`border border-line px-4 py-4 ${
            m.kind === "alert"
              ? "bg-live/5 border-live/30"
              : m.kind === "doc"
                ? "bg-chalk-dim/40"
                : "bg-white/50"
          }`}
        >
          <div className="flex items-start gap-3">
            <span className="text-lg leading-none" aria-hidden>
              {kindIcon(m.kind)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-snug">{m.title}</p>
              {m.body ? (
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted">
                  {m.body}
                </p>
              ) : null}
              <p className="mt-2 text-xs tracking-wide text-muted/80">
                Publicado {formatWhen(m.published_at)}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
