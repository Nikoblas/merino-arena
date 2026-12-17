"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import {
  PublicShowBoard,
  type PubAthlete,
  type PubClass,
  type PubClub,
  type PubDay,
  type PubHorse,
  type PubMessage,
} from "@/components/PublicShowBoard";
import { useDemoDb } from "@/lib/demo-store";
import { getSupabaseBrowser, hasSupabaseEnv } from "@/lib/supabase/browser";

type ShowHead = {
  id: string;
  name: string;
  slug: string;
  venue?: string | null;
  starts_on?: string | null;
  ends_on?: string | null;
};

export default function PublicShowPage() {
  const params = useParams<{ slug: string }>();
  const demo = useDemoDb();
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState<ShowHead | null>(null);
  const [days, setDays] = useState<PubDay[]>([]);
  const [classes, setClasses] = useState<PubClass[]>([]);
  const [messages, setMessages] = useState<PubMessage[]>([]);
  const [athletes, setAthletes] = useState<PubAthlete[]>([]);
  const [horses, setHorses] = useState<PubHorse[]>([]);
  const [clubs, setClubs] = useState<PubClub[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function fromDemo() {
      const s = demo.shows.find(
        (x) => x.slug === params.slug && x.is_published,
      );
      if (!s) {
        if (!cancelled) {
          setShow(null);
          setLoading(false);
        }
        return;
      }
      const d = demo.show_days
        .filter((x) => x.show_id === s.id)
        .sort((a, b) => a.sort_order - b.sort_order);
      const c = demo.classes
        .filter((x) => x.show_id === s.id && x.is_published)
        .sort((a, b) => a.sort_order - b.sort_order);
      const classIds = new Set(c.map((x) => x.id));
      const ents = demo.entries.filter(
        (e) => classIds.has(e.class_id) && e.kind !== "pause",
      );
      const athIds = new Set(
        ents.map((e) => e.athlete_id).filter(Boolean) as string[],
      );
      const horIds = new Set(
        ents.map((e) => e.horse_id).filter(Boolean) as string[],
      );
      const clubIds = new Set(
        ents.map((e) => e.club_id).filter(Boolean) as string[],
      );

      if (cancelled) return;
      setShow(s);
      setDays(d);
      setClasses(c);
      setMessages([]);
      setAthletes(
        demo.athletes
          .filter((a) => athIds.has(a.id))
          .map((a) => ({
            id: a.id,
            first_name: a.first_name,
            last_name: a.last_name,
            club_name: demo.clubs.find((cl) => cl.id === a.club_id)?.name,
          }))
          .sort((a, b) =>
            `${a.last_name} ${a.first_name}`.localeCompare(
              `${b.last_name} ${b.first_name}`,
              "es",
            ),
          ),
      );
      setHorses(
        demo.horses
          .filter((h) => horIds.has(h.id))
          .map((h) => ({ id: h.id, name: h.name }))
          .sort((a, b) => a.name.localeCompare(b.name, "es")),
      );
      setClubs(
        demo.clubs
          .filter((cl) => clubIds.has(cl.id))
          .map((cl) => ({ id: cl.id, name: cl.name }))
          .sort((a, b) => a.name.localeCompare(b.name, "es")),
      );
      setLoading(false);
    }

    async function fromSupabase() {
      const sb = getSupabaseBrowser();
      if (!sb) {
        await fromDemo();
        return;
      }

      const { data: s } = await sb
        .from("shows")
        .select("id,name,slug,venue,starts_on,ends_on,is_published")
        .eq("slug", params.slug)
        .eq("is_published", true)
        .maybeSingle();

      if (!s) {
        if (!cancelled) {
          setShow(null);
          setLoading(false);
        }
        return;
      }

      const [{ data: d }, { data: c }, { data: msgs }] = await Promise.all([
        sb
          .from("show_days")
          .select("id,day_date,label,sort_order")
          .eq("show_id", s.id)
          .order("sort_order"),
        sb
          .from("classes")
          .select(
            "id,show_day_id,name,height_cm,scheduled_at,status,sort_order,is_published",
          )
          .eq("show_id", s.id)
          .eq("is_published", true)
          .order("sort_order"),
        sb
          .from("show_messages")
          .select("id,title,body,kind,sort_order,published_at")
          .eq("show_id", s.id)
          .eq("is_published", true)
          .order("sort_order"),
      ]);

      const classRows = (c || []) as PubClass[];
      const classIds = classRows.map((x) => x.id);

      let ath: PubAthlete[] = [];
      let hor: PubHorse[] = [];
      let clb: PubClub[] = [];

      if (classIds.length > 0) {
        const { data: ents } = await sb
          .from("entries")
          .select("athlete_id,horse_id,club_id")
          .in("class_id", classIds);

        type EntRow = {
          athlete_id: string;
          horse_id: string;
          club_id: string | null;
        };
        const entryRows = (ents || []) as EntRow[];

        const athleteIds = [
          ...new Set(entryRows.map((e) => e.athlete_id).filter(Boolean)),
        ];
        const horseIds = [
          ...new Set(entryRows.map((e) => e.horse_id).filter(Boolean)),
        ];
        const clubIds = [
          ...new Set(
            entryRows
              .map((e) => e.club_id)
              .filter((id): id is string => Boolean(id)),
          ),
        ];

        const [athRes, horRes, clubRes] = await Promise.all([
          athleteIds.length
            ? sb
                .from("athletes")
                .select("id,first_name,last_name,club_id,clubs(name)")
                .in("id", athleteIds)
            : Promise.resolve({ data: [] as unknown[] }),
          horseIds.length
            ? sb.from("horses").select("id,name").in("id", horseIds)
            : Promise.resolve({ data: [] as unknown[] }),
          clubIds.length
            ? sb.from("clubs").select("id,name").in("id", clubIds)
            : Promise.resolve({ data: [] as unknown[] }),
        ]);

        ath = ((athRes.data || []) as Array<{
          id: string;
          first_name: string;
          last_name: string;
          clubs?: { name?: string } | { name?: string }[] | null;
        }>)
          .map((a) => ({
            id: a.id,
            first_name: a.first_name,
            last_name: a.last_name,
            club_name: Array.isArray(a.clubs)
              ? a.clubs[0]?.name
              : a.clubs?.name,
          }))
          .sort((a, b) =>
            `${a.last_name} ${a.first_name}`.localeCompare(
              `${b.last_name} ${b.first_name}`,
              "es",
            ),
          );

        hor = ((horRes.data || []) as PubHorse[]).sort((a, b) =>
          a.name.localeCompare(b.name, "es"),
        );
        clb = ((clubRes.data || []) as PubClub[]).sort((a, b) =>
          a.name.localeCompare(b.name, "es"),
        );
      }

      if (cancelled) return;
      setShow(s);
      setDays((d || []) as PubDay[]);
      setClasses(classRows);
      setMessages((msgs || []) as PubMessage[]);
      setAthletes(ath);
      setHorses(hor);
      setClubs(clb);
      setLoading(false);
    }

    setLoading(true);
    if (hasSupabaseEnv()) void fromSupabase();
    else void fromDemo();

    return () => {
      cancelled = true;
    };
  }, [params.slug, demo]);

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center px-5 py-20 text-muted">
        Cargando concurso…
      </main>
    );
  }

  if (!show) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-5 py-20">
        <BrandMark />
        <p className="mt-8 text-muted">Concurso no encontrado o no publicado.</p>
        <Link href="/" className="mt-4 text-turf underline">
          Volver
        </Link>
      </main>
    );
  }

  const dateLabel = [show.starts_on, show.ends_on]
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(" → ");

  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-line bg-ink px-5 py-6 text-chalk md:px-10">
        <BrandMark tone="light" size="sm" />
        <h1 className="font-display mt-8 text-3xl tracking-wide md:text-5xl">
          {show.name}
        </h1>
        <p className="mt-3 text-chalk/70">
          {[show.venue, dateLabel].filter(Boolean).join(" · ")}
        </p>
      </header>

      <div className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 md:px-10 md:py-10">
        <PublicShowBoard
          slug={show.slug}
          days={days}
          classes={classes}
          messages={messages}
          athletes={athletes}
          horses={horses}
          clubs={clubs}
        />
      </div>
    </main>
  );
}
