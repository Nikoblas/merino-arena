import { NextResponse } from "next/server";
import {
  AZKORRA_CLUBS,
  AZKORRA_CRUZADAS,
  AZKORRA_REGISTRATIONS,
  normalizeAthleteKey,
  normalizeHorseKey,
  splitAthleteName,
} from "@/lib/azkorra-registrations";
import { getSupabaseAdmin, hasServiceRole } from "@/lib/supabase/admin";

const SHOW_ID = "33333333-3333-3333-3333-333333333333";
const ORG_ID = "11111111-1111-1111-1111-111111111111";
const DAY1 = "44444444-4444-4444-4444-444444444401";
const DAY2 = "44444444-4444-4444-4444-444444444402";

const CLUB_IDS: Record<string, string> = {
  SDU: "22222222-2222-2222-2222-222222222201",
  "Lucia & Alejandro": "22222222-2222-2222-2222-222222222202",
  Burtotxa: "22222222-2222-2222-2222-222222222203",
  Gaubea: "22222222-2222-2222-2222-222222222204",
  "Zelai Alai": "22222222-2222-2222-2222-222222222205",
};

/** Importa clubs, atletas, caballos e inscritos por prueba en Azkorra. */
export async function POST() {
  if (!hasServiceRole()) {
    return NextResponse.json(
      { error: "Sin SUPABASE_SERVICE_ROLE_KEY" },
      { status: 503 },
    );
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin no disponible" }, { status: 503 });
  }

  // Asegurar clase Cruzadas (sábado)
  const { data: existingCruzadas } = await admin
    .from("classes")
    .select("id")
    .eq("show_id", SHOW_ID)
    .eq("show_day_id", DAY1)
    .eq("height_cm", AZKORRA_CRUZADAS.height_cm)
    .maybeSingle();

  if (!existingCruzadas) {
    const { error: cruzErr } = await admin.from("classes").insert({
      show_id: SHOW_ID,
      show_day_id: DAY1,
      name: AZKORRA_CRUZADAS.name,
      height_cm: AZKORRA_CRUZADAS.height_cm,
      scheduled_at: "2026-12-19T14:00:00+01:00",
      is_published: true,
      status: "scheduled",
      sort_order: -1,
    });
    if (cruzErr) {
      return NextResponse.json({ error: cruzErr.message }, { status: 400 });
    }
  }

  const { data: classes, error: classErr } = await admin
    .from("classes")
    .select("id, show_day_id, height_cm")
    .eq("show_id", SHOW_ID);

  if (classErr || !classes) {
    return NextResponse.json(
      { error: classErr?.message ?? "Sin pruebas" },
      { status: 400 },
    );
  }

  const classByDayHeight = new Map<string, string>();
  for (const c of classes) {
    classByDayHeight.set(`${c.show_day_id}:${c.height_cm ?? -1}`, c.id);
  }

  // Clubs participantes
  const { error: clubErr } = await admin.from("clubs").upsert(
    AZKORRA_CLUBS.map((name) => ({
      id: CLUB_IDS[name],
      organization_id: ORG_ID,
      name,
    })),
    { onConflict: "id" },
  );
  if (clubErr) {
    return NextResponse.json({ error: clubErr.message }, { status: 400 });
  }

  // Atletas y caballos únicos
  const athleteMap = new Map<string, string>();
  const horseMap = new Map<string, string>();
  const athletesPayload: {
    organization_id: string;
    club_id: string;
    first_name: string;
    last_name: string;
  }[] = [];
  const horsesPayload: { organization_id: string; name: string }[] = [];

  for (const reg of AZKORRA_REGISTRATIONS) {
    const aKey = normalizeAthleteKey(reg.athlete);
    if (!athleteMap.has(aKey)) {
      athleteMap.set(aKey, aKey); // placeholder until insert returns ids
      const { first_name, last_name } = splitAthleteName(reg.athlete);
      athletesPayload.push({
        organization_id: ORG_ID,
        club_id: CLUB_IDS[reg.club],
        first_name,
        last_name,
      });
    }
    const hKey = normalizeHorseKey(reg.horse);
    if (!horseMap.has(hKey)) {
      horseMap.set(hKey, hKey);
      horsesPayload.push({ organization_id: ORG_ID, name: reg.horse.trim() });
    }
  }

  // Reutilizar atletas/caballos ya existentes por nombre en la org
  const { data: existingAthletes } = await admin
    .from("athletes")
    .select("id, first_name, last_name")
    .eq("organization_id", ORG_ID);
  const { data: existingHorses } = await admin
    .from("horses")
    .select("id, name")
    .eq("organization_id", ORG_ID);

  const athleteIdByKey = new Map<string, string>();
  for (const a of existingAthletes ?? []) {
    athleteIdByKey.set(
      normalizeAthleteKey(`${a.first_name} ${a.last_name}`),
      a.id,
    );
  }
  const horseIdByKey = new Map<string, string>();
  for (const h of existingHorses ?? []) {
    horseIdByKey.set(normalizeHorseKey(h.name), h.id);
  }

  const athletesToInsert = athletesPayload.filter(
    (a) =>
      !athleteIdByKey.has(
        normalizeAthleteKey(`${a.first_name} ${a.last_name}`),
      ),
  );
  if (athletesToInsert.length) {
    const { data: insertedAth, error: athErr } = await admin
      .from("athletes")
      .insert(athletesToInsert)
      .select("id, first_name, last_name");
    if (athErr) {
      return NextResponse.json({ error: athErr.message }, { status: 400 });
    }
    for (const a of insertedAth ?? []) {
      athleteIdByKey.set(
        normalizeAthleteKey(`${a.first_name} ${a.last_name}`),
        a.id,
      );
    }
  }

  const horsesToInsert = horsesPayload.filter(
    (h) => !horseIdByKey.has(normalizeHorseKey(h.name)),
  );
  if (horsesToInsert.length) {
    const { data: insertedHor, error: horErr } = await admin
      .from("horses")
      .insert(horsesToInsert)
      .select("id, name");
    if (horErr) {
      return NextResponse.json({ error: horErr.message }, { status: 400 });
    }
    for (const h of insertedHor ?? []) {
      horseIdByKey.set(normalizeHorseKey(h.name), h.id);
    }
  }

  // Borrar entries previas de este show (y results en cascada)
  const classIds = classes.map((c) => c.id);
  if (classIds.length) {
    await admin.from("entries").delete().in("class_id", classIds);
  }

  const dayIdByKey = { sat: DAY1, sun: DAY2 } as const;
  const orderByClass = new Map<string, number>();
  const entriesPayload: {
    class_id: string;
    athlete_id: string;
    horse_id: string;
    club_id: string;
    start_order: number;
  }[] = [];

  for (const reg of AZKORRA_REGISTRATIONS) {
    const athleteId = athleteIdByKey.get(normalizeAthleteKey(reg.athlete));
    const horseId = horseIdByKey.get(normalizeHorseKey(reg.horse));
    if (!athleteId || !horseId) continue;

    for (const day of reg.days) {
      const dayId = dayIdByKey[day];
      const classId = classByDayHeight.get(`${dayId}:${reg.height_cm}`);
      if (!classId) continue;
      const next = (orderByClass.get(classId) ?? 0) + 1;
      orderByClass.set(classId, next);
      entriesPayload.push({
        class_id: classId,
        athlete_id: athleteId,
        horse_id: horseId,
        club_id: CLUB_IDS[reg.club],
        start_order: next,
      });
    }
  }

  const { data: insertedEntries, error: entErr } = await admin
    .from("entries")
    .insert(entriesPayload)
    .select("id");
  if (entErr) {
    return NextResponse.json({ error: entErr.message }, { status: 400 });
  }

  const resultsPayload = (insertedEntries ?? []).map((e) => ({
    entry_id: e.id,
    faults: 0,
    time_seconds: null,
    rank: null,
    status: "pending",
  }));
  if (resultsPayload.length) {
    const { error: resErr } = await admin.from("results").insert(resultsPayload);
    if (resErr) {
      return NextResponse.json({ error: resErr.message }, { status: 400 });
    }
  }

  return NextResponse.json({
    ok: true,
    clubs: AZKORRA_CLUBS.length,
    athletes: athleteIdByKey.size,
    horses: horseIdByKey.size,
    entries: entriesPayload.length,
  });
}
