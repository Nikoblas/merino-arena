"use client";

import { useSyncExternalStore } from "react";
import {
  AZKORRA_CLUBS,
  AZKORRA_CRUZADAS,
  AZKORRA_REGISTRATIONS,
  normalizeAthleteKey,
  normalizeHorseKey,
  splitAthleteName,
} from "./azkorra-registrations";
import { uid, slugify } from "./id";
import type {
  Athlete,
  Class,
  Club,
  DemoDb,
  Entry,
  Horse,
  Impulsos,
  LedgerEntry,
  Organization,
  Result,
  ResultStatus,
  Show,
  ShowDay,
} from "./types";

const KEY = "merino-arena-demo-v8";
const AZKORRA_SLUG = "jumping-azkorra-iurreta-2026";

/** Mismos UUIDs que supabase/seed-azkorra.sql (lista Supabase ↔ ficha local). */
export const AZKORRA_IDS = {
  org: "11111111-1111-1111-1111-111111111111",
  club: "22222222-2222-2222-2222-222222222222",
  show: "33333333-3333-3333-3333-333333333333",
  day1: "44444444-4444-4444-4444-444444444401",
  day2: "44444444-4444-4444-4444-444444444402",
} as const;

/** Fallback local si Supabase no tiene datos aún. */
/** Solo modo demo local (sin Supabase). No uses credenciales reales aquí. */
export const DEMO_LOGIN = {
  email: "demo@equipomerino.com",
  password: "demo-local",
} as const;

function emptyDb(): DemoDb {
  return {
    profiles: [],
    session_user_id: null,
    organizations: [],
    memberships: [],
    clubs: [],
    athletes: [],
    horses: [],
    shows: [],
    show_days: [],
    classes: [],
    entries: [],
    results: [],
    ledger_entries: [],
  };
}

/** Stable SSR snapshot — getServerSnapshot must return a cached value. */
const SERVER_SNAPSHOT: DemoDb = emptyDb();

let cachedRaw: string | null = null;
let cachedDb: DemoDb | null = null;

type SeedClass = {
  name: string;
  height_cm: number;
  scheduled_at?: string;
};

function addDayClasses(
  db: DemoDb,
  showId: string,
  dayId: string,
  classes: SeedClass[],
) {
  classes.forEach((c, i) => {
    db.classes.push({
      id: uid("class"),
      show_id: showId,
      show_day_id: dayId,
      name: c.name,
      height_cm: c.height_cm,
      scheduled_at: c.scheduled_at,
      is_published: true,
      orders_published: true,
      status: "scheduled",
      sort_order: i,
    });
  });
}

function seedAzkorraClasses(
  db: DemoDb,
  showId: string,
  day1Id: string,
  day2Id: string,
) {
  // Cruzadas solo sábado (antes del 0,50)
  addDayClasses(db, showId, day1Id, [
    {
      name: AZKORRA_CRUZADAS.name,
      height_cm: AZKORRA_CRUZADAS.height_cm,
      scheduled_at: AZKORRA_CRUZADAS.scheduled_at_sat,
    },
    {
      name: "01 · 0,50 m - Acc. sin desempate 238.2.1",
      height_cm: 50,
      scheduled_at: "2026-12-19T14:25:00",
    },
    {
      name: "02 · 0,70 m - Acc. sin desempate 238.2.1",
      height_cm: 70,
      scheduled_at: "2026-12-19T14:45:00",
    },
    {
      name: "03 · 0,80 m - Acc. sin desempate 238.2.1",
      height_cm: 80,
      scheduled_at: "2026-12-19T15:25:00",
    },
    {
      name: "04 · 1,00 m - Acc. sin desempate 238.2.1",
      height_cm: 100,
      scheduled_at: "2026-12-19T16:20:00",
    },
    {
      name: "05 · 1,10 m - Acc. sin desempate 238.2.1",
      height_cm: 110,
      scheduled_at: "2026-12-19T17:00:00",
    },
  ]);

  addDayClasses(db, showId, day2Id, [
    {
      name: "06 · 0,50 m - Acc. sin desempate 238.2.1",
      height_cm: 50,
      scheduled_at: "2026-12-20T10:30:00",
    },
    {
      name: "07 · 0,70 m - Acc. sin desempate 238.2.1",
      height_cm: 70,
      scheduled_at: "2026-12-20T11:00:00",
    },
    {
      name: "08 · 0,80 m - Acc. sin desempate 238.2.1",
      height_cm: 80,
      scheduled_at: "2026-12-20T11:35:00",
    },
    {
      name: "09 · 1,00 m - Acc. sin desempate 238.2.1",
      height_cm: 100,
      scheduled_at: "2026-12-20T12:25:00",
    },
    {
      name: "10 · 1,10 m - Acc. sin desempate 238.2.1",
      height_cm: 110,
      scheduled_at: "2026-12-20T13:25:00",
    },
  ]);
}

/** Clubs + atletas + caballos + entries por prueba (día + altura). */
function seedAzkorraRegistrations(
  db: DemoDb,
  orgId: string,
  showId: string,
  day1Id: string,
  day2Id: string,
) {
  const clubIds = new Map<string, string>();
  for (const name of AZKORRA_CLUBS) {
    const existing = db.clubs.find(
      (c) => c.organization_id === orgId && c.name === name,
    );
    if (existing) {
      clubIds.set(name, existing.id);
      continue;
    }
    const id = uid("club");
    db.clubs.push({ id, organization_id: orgId, name });
    clubIds.set(name, id);
  }

  const athleteIds = new Map<string, string>();
  const horseIds = new Map<string, string>();

  for (const reg of AZKORRA_REGISTRATIONS) {
    const aKey = normalizeAthleteKey(reg.athlete);
    if (!athleteIds.has(aKey)) {
      const found = db.athletes.find(
        (a) =>
          a.organization_id === orgId &&
          normalizeAthleteKey(`${a.first_name} ${a.last_name}`) === aKey,
      );
      if (found) {
        athleteIds.set(aKey, found.id);
      } else {
        const { first_name, last_name } = splitAthleteName(reg.athlete);
        const id = uid("ath");
        db.athletes.push({
          id,
          organization_id: orgId,
          club_id: clubIds.get(reg.club) ?? null,
          first_name,
          last_name,
        });
        athleteIds.set(aKey, id);
      }
    }

    const hKey = normalizeHorseKey(reg.horse);
    if (!horseIds.has(hKey)) {
      const found = db.horses.find(
        (h) =>
          h.organization_id === orgId &&
          normalizeHorseKey(h.name) === hKey,
      );
      if (found) {
        horseIds.set(hKey, found.id);
      } else {
        const id = uid("hor");
        db.horses.push({
          id,
          organization_id: orgId,
          name: reg.horse.trim(),
        });
        horseIds.set(hKey, id);
      }
    }
  }

  const dayIdByKey = { sat: day1Id, sun: day2Id } as const;
  const orderByClass = new Map<string, number>();

  for (const reg of AZKORRA_REGISTRATIONS) {
    const athleteId = athleteIds.get(normalizeAthleteKey(reg.athlete))!;
    const horseId = horseIds.get(normalizeHorseKey(reg.horse))!;
    const clubId = clubIds.get(reg.club) ?? null;

    for (const day of reg.days) {
      const dayId = dayIdByKey[day];
      const klass = db.classes.find(
        (c) =>
          c.show_id === showId &&
          c.show_day_id === dayId &&
          (c.height_cm ?? -1) === reg.height_cm,
      );
      if (!klass) continue;

      const already = db.entries.some(
        (e) =>
          e.class_id === klass.id &&
          e.athlete_id === athleteId &&
          e.horse_id === horseId,
      );
      if (already) continue;

      const next = (orderByClass.get(klass.id) ?? 0) + 1;
      orderByClass.set(klass.id, next);
      const entryId = uid("ent");
      db.entries.push({
        id: entryId,
        class_id: klass.id,
        kind: "pair",
        athlete_id: athleteId,
        horse_id: horseId,
        club_id: clubId,
        start_order: next,
      });
      db.results.push({
        id: uid("res"),
        entry_id: entryId,
        faults: 0,
        time_seconds: null,
        rank: null,
        status: "pending",
        impulsos: null,
        updated_at: new Date().toISOString(),
      });
    }
  }
}

function ensureCruzadasClass(
  db: DemoDb,
  showId: string,
  day1Id: string,
) {
  const exists = db.classes.some(
    (c) =>
      c.show_id === showId &&
      c.show_day_id === day1Id &&
      (c.height_cm ?? -1) === AZKORRA_CRUZADAS.height_cm,
  );
  if (exists) return;
  db.classes.unshift({
    id: uid("class"),
    show_id: showId,
    show_day_id: day1Id,
    name: AZKORRA_CRUZADAS.name,
    height_cm: AZKORRA_CRUZADAS.height_cm,
    scheduled_at: AZKORRA_CRUZADAS.scheduled_at_sat,
    is_published: true,
    orders_published: true,
    status: "scheduled",
    sort_order: -1,
  });
}

/** Remapea Azkorra a los UUIDs fijos de Supabase si el slug coincide. */
function remapAzkorraIds(db: DemoDb) {
  const show = db.shows.find((s) => s.slug === AZKORRA_SLUG);
  if (!show || show.id === AZKORRA_IDS.show) return;

  const oldShowId = show.id;
  const days = db.show_days
    .filter((d) => d.show_id === oldShowId)
    .sort((a, b) => a.sort_order - b.sort_order);
  const oldDay1 = days[0]?.id;
  const oldDay2 = days[1]?.id;

  show.id = AZKORRA_IDS.show;
  for (const d of db.show_days) {
    if (d.show_id === oldShowId) d.show_id = AZKORRA_IDS.show;
  }
  for (const c of db.classes) {
    if (c.show_id === oldShowId) c.show_id = AZKORRA_IDS.show;
  }
  if (oldDay1) {
    for (const d of db.show_days) {
      if (d.id === oldDay1) d.id = AZKORRA_IDS.day1;
    }
    for (const c of db.classes) {
      if (c.show_day_id === oldDay1) c.show_day_id = AZKORRA_IDS.day1;
    }
  }
  if (oldDay2) {
    for (const d of db.show_days) {
      if (d.id === oldDay2) d.id = AZKORRA_IDS.day2;
    }
    for (const c of db.classes) {
      if (c.show_day_id === oldDay2) c.show_day_id = AZKORRA_IDS.day2;
    }
  }
}

/** Normaliza datos antiguos (sin kind / orders_published / impulsos). */
function migrateDb(db: DemoDb): DemoDb {
  remapAzkorraIds(db);
  for (const c of db.classes) {
    if (typeof c.orders_published !== "boolean") {
      c.orders_published = !!c.is_published;
    }
  }
  for (const e of db.entries) {
    if (!e.kind) e.kind = "pair";
  }
  for (const r of db.results) {
    if (r.impulsos === undefined) r.impulsos = null;
    if (r.rank != null) r.rank = null;
  }
  return db;
}

/** Seed based on Equipe show 76340, moved to 19–20 Dec 2026. */
function seedIfEmpty(db: DemoDb): DemoDb {
  if (db.organizations.length === 0) {
    const userId = uid("user");
    const orgId = AZKORRA_IDS.org;
    const clubId = AZKORRA_IDS.club;
    const showId = AZKORRA_IDS.show;
    const day1Id = AZKORRA_IDS.day1;
    const day2Id = AZKORRA_IDS.day2;

    db.profiles.push({
      id: userId,
      email: DEMO_LOGIN.email,
      full_name: "Aitor Merino",
      password: DEMO_LOGIN.password,
    });
    db.session_user_id = null;
    db.organizations.push({
      id: orgId,
      name: "Equipo Merino",
      slug: "equipo-merino",
      created_at: new Date().toISOString(),
    });
    db.memberships.push({
      id: uid("mem"),
      organization_id: orgId,
      user_id: userId,
      role: "owner",
    });
    db.clubs.push({
      id: clubId,
      organization_id: orgId,
      name: "CDH Azkorra de Iurreta",
    });

    db.shows.push({
      id: showId,
      organization_id: orgId,
      name: "Jumping Azkorra Iurreta – CSS*",
      slug: AZKORRA_SLUG,
      venue: "Club Deportivo de Hípica Azkorra, Iurreta",
      starts_on: "2026-12-19",
      ends_on: "2026-12-20",
      is_published: true,
    });
    db.show_days.push(
      {
        id: day1Id,
        show_id: showId,
        day_date: "2026-12-19",
        label: "Sábado 19",
        sort_order: 0,
      },
      {
        id: day2Id,
        show_id: showId,
        day_date: "2026-12-20",
        label: "Domingo 20",
        sort_order: 1,
      },
    );

    seedAzkorraClasses(db, showId, day1Id, day2Id);
    seedAzkorraRegistrations(db, orgId, showId, day1Id, day2Id);
    return db;
  }

  // Si ya había concurso Azkorra sin inscritos, completar entradas por prueba.
  const show = db.shows.find((s) => s.slug === AZKORRA_SLUG);
  if (!show) return db;
  const days = db.show_days
    .filter((d) => d.show_id === show.id)
    .sort((a, b) => a.sort_order - b.sort_order);
  const day1Id = days[0]?.id;
  const day2Id = days[1]?.id;
  if (!day1Id || !day2Id) return db;

  ensureCruzadasClass(db, show.id, day1Id);

  const classIds = new Set(
    db.classes.filter((c) => c.show_id === show.id).map((c) => c.id),
  );
  const hasEntries = db.entries.some((e) => classIds.has(e.class_id));
  if (!hasEntries) {
    seedAzkorraRegistrations(
      db,
      show.organization_id,
      show.id,
      day1Id,
      day2Id,
    );
  }
  return db;
}

function persistQuiet(db: DemoDb) {
  const raw = JSON.stringify(db);
  localStorage.setItem(KEY, raw);
  cachedRaw = raw;
  cachedDb = db;
}

export function loadDb(): DemoDb {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== null && raw === cachedRaw && cachedDb) return cachedDb;
    if (!raw) {
      // getSnapshot debe ser puro: no disparar eventos aquí
      const seeded = migrateDb(seedIfEmpty(emptyDb()));
      persistQuiet(seeded);
      return seeded;
    }
    const parsed = migrateDb(seedIfEmpty(JSON.parse(raw) as DemoDb));
    if (JSON.stringify(parsed) !== raw) {
      persistQuiet(parsed);
      return parsed;
    }
    cachedRaw = raw;
    cachedDb = parsed;
    return parsed;
  } catch {
    const seeded = migrateDb(seedIfEmpty(emptyDb()));
    persistQuiet(seeded);
    return seeded;
  }
}

export function saveDb(db: DemoDb) {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(db);
  localStorage.setItem(KEY, raw);
  cachedRaw = raw;
  cachedDb = db;
  window.dispatchEvent(new Event("merino-db"));
}

export function resetDemo() {
  localStorage.removeItem(KEY);
  cachedRaw = null;
  cachedDb = null;
  const seeded = migrateDb(seedIfEmpty(emptyDb()));
  saveDb(seeded);
  return seeded;
}

export function useDemoDb() {
  return useSyncExternalStore(
    (onStoreChange) => {
      const handler = () => onStoreChange();
      window.addEventListener("merino-db", handler);
      window.addEventListener("storage", handler);
      return () => {
        window.removeEventListener("merino-db", handler);
        window.removeEventListener("storage", handler);
      };
    },
    loadDb,
    () => SERVER_SNAPSHOT,
  );
}

export function demoSignup(email: string, fullName: string, orgName: string) {
  const db = loadDb();
  const userId = uid("user");
  const orgId = uid("org");
  db.profiles.push({ id: userId, email, full_name: fullName });
  db.session_user_id = userId;
  const org: Organization = {
    id: orgId,
    name: orgName,
    slug: slugify(orgName) || uid("org"),
    created_at: new Date().toISOString(),
  };
  db.organizations.push(org);
  db.memberships.push({
    id: uid("mem"),
    organization_id: orgId,
    user_id: userId,
    role: "owner",
  });
  saveDb(db);
  return { userId, org };
}

export function demoLogin(email: string, password: string) {
  const db = loadDb();
  const profile = db.profiles.find(
    (p) => p.email.toLowerCase() === email.toLowerCase(),
  );
  if (!profile) {
    return { ok: false as const, error: "Usuario no encontrado" };
  }
  if (profile.password && profile.password !== password) {
    return { ok: false as const, error: "Contraseña incorrecta" };
  }
  db.session_user_id = profile.id;
  saveDb(db);
  return { ok: true as const, profile };
}

export function demoLogout() {
  const db = loadDb();
  db.session_user_id = null;
  saveDb(db);
}

export function upsertShow(input: Omit<Show, "id"> & { id?: string }) {
  const db = loadDb();
  if (input.id) {
    const i = db.shows.findIndex((s) => s.id === input.id);
    if (i >= 0) db.shows[i] = { ...db.shows[i], ...input, id: input.id };
  } else {
    db.shows.push({ ...input, id: uid("show") } as Show);
  }
  saveDb(db);
}

export function addShowDay(day: Omit<ShowDay, "id">) {
  const db = loadDb();
  db.show_days.push({ ...day, id: uid("day") });
  saveDb(db);
}

export function addClass(
  item: Omit<Class, "id" | "status" | "orders_published"> & {
    status?: Class["status"];
    orders_published?: boolean;
  },
) {
  const db = loadDb();
  db.classes.push({
    ...item,
    id: uid("class"),
    status: item.status ?? "scheduled",
    orders_published: item.orders_published ?? false,
  });
  saveDb(db);
}

export function addClub(item: Omit<Club, "id">) {
  const db = loadDb();
  db.clubs.push({ ...item, id: uid("club") });
  saveDb(db);
}

export function addAthlete(item: Omit<Athlete, "id">) {
  const db = loadDb();
  db.athletes.push({ ...item, id: uid("ath") });
  saveDb(db);
}

export function addHorse(item: Omit<Horse, "id">) {
  const db = loadDb();
  db.horses.push({ ...item, id: uid("hor") });
  saveDb(db);
}

export function addEntry(
  item: Omit<Entry, "id" | "kind"> & { kind?: Entry["kind"] },
) {
  const db = loadDb();
  const id = uid("ent");
  db.entries.push({ ...item, id, kind: item.kind ?? "pair" });
  db.results.push({
    id: uid("res"),
    entry_id: id,
    faults: 0,
    time_seconds: null,
    rank: null,
    status: "pending",
    impulsos: null,
    updated_at: new Date().toISOString(),
  });
  saveDb(db);
}

export function ensureResult(entryId: string): Result {
  const db = loadDb();
  let r = db.results.find((x) => x.entry_id === entryId);
  if (!r) {
    r = {
      id: uid("res"),
      entry_id: entryId,
      faults: 0,
      time_seconds: null,
      rank: null,
      status: "pending",
      impulsos: null,
      updated_at: new Date().toISOString(),
    };
    db.results.push(r);
    saveDb(db);
  }
  return r;
}

export function patchResult(
  entryId: string,
  patch: Partial<
    Pick<Result, "faults" | "time_seconds" | "status" | "impulsos">
  >,
) {
  const db = loadDb();
  let i = db.results.findIndex((r) => r.entry_id === entryId);
  if (i < 0) {
    db.results.push({
      id: uid("res"),
      entry_id: entryId,
      faults: 0,
      time_seconds: null,
      rank: null,
      status: "pending",
      impulsos: null,
      updated_at: new Date().toISOString(),
    });
    i = db.results.length - 1;
  }
  db.results[i] = {
    ...db.results[i],
    ...patch,
    rank: null,
    updated_at: new Date().toISOString(),
  };
  saveDb(db);
  return db.results[i];
}

/** @deprecated Usa patchResult. */
export function saveResult(
  entryId: string,
  patch: Partial<
    Pick<Result, "faults" | "time_seconds" | "status" | "impulsos" | "rank">
  >,
) {
  const { rank: _rank, ...rest } = patch;
  return patchResult(entryId, rest);
}

export function setClassStatus(classId: string, status: Class["status"]) {
  const db = loadDb();
  const i = db.classes.findIndex((c) => c.id === classId);
  if (i >= 0) db.classes[i].status = status;
  saveDb(db);
}

export function setOrdersPublished(classId: string, published: boolean) {
  const db = loadDb();
  const i = db.classes.findIndex((c) => c.id === classId);
  if (i < 0) return;
  db.classes[i].orders_published = published;
  if (published) db.classes[i].is_published = true;
  saveDb(db);
}

export function finalizeClass(classId: string) {
  const db = loadDb();
  const i = db.classes.findIndex((c) => c.id === classId);
  if (i < 0) return;
  db.classes[i].status = "finished";
  db.classes[i].is_published = true;
  db.classes[i].orders_published = true;
  saveDb(db);
}

export function reopenClass(classId: string) {
  const db = loadDb();
  const i = db.classes.findIndex((c) => c.id === classId);
  if (i < 0) return;
  db.classes[i].status = "live";
  saveDb(db);
}

export function reorderEntries(classId: string, orderedIds: string[]) {
  const db = loadDb();
  orderedIds.forEach((id, idx) => {
    const i = db.entries.findIndex((e) => e.id === id && e.class_id === classId);
    if (i >= 0) db.entries[i].start_order = idx + 1;
  });
  saveDb(db);
}

export function addPauseEntry(
  classId: string,
  opts?: { afterOrder?: number; pauseSeconds?: number },
) {
  const db = loadDb();
  const entries = db.entries
    .filter((e) => e.class_id === classId)
    .sort((a, b) => a.start_order - b.start_order);
  const pauseSeconds = opts?.pauseSeconds ?? 60;
  const after = opts?.afterOrder;
  let insertAt = entries.length + 1;
  if (after != null) {
    insertAt = after + 1;
    for (const e of entries) {
      if (e.start_order >= insertAt) e.start_order += 1;
    }
  } else {
    insertAt = (entries[entries.length - 1]?.start_order ?? 0) + 1;
  }
  const id = uid("ent");
  db.entries.push({
    id,
    class_id: classId,
    kind: "pause",
    athlete_id: null,
    horse_id: null,
    club_id: null,
    start_order: insertAt,
    pause_seconds: pauseSeconds,
  });
  db.results.push({
    id: uid("res"),
    entry_id: id,
    faults: 0,
    time_seconds: pauseSeconds,
    rank: null,
    status: "pending",
    impulsos: null,
    updated_at: new Date().toISOString(),
  });
  saveDb(db);
  return id;
}

export function deleteEntry(entryId: string) {
  const db = loadDb();
  const entry = db.entries.find((e) => e.id === entryId);
  if (!entry) return;
  db.entries = db.entries.filter((e) => e.id !== entryId);
  db.results = db.results.filter((r) => r.entry_id !== entryId);
  const remaining = db.entries
    .filter((e) => e.class_id === entry.class_id)
    .sort((a, b) => a.start_order - b.start_order);
  remaining.forEach((e, idx) => {
    e.start_order = idx + 1;
  });
  saveDb(db);
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Sorteo: conserva pausas; separa repeticiones; zonas prev/next del día. */
export function shuffleStartOrder(classId: string) {
  const db = loadDb();
  const klass = db.classes.find((c) => c.id === classId);
  if (!klass) return;

  const all = db.entries
    .filter((e) => e.class_id === classId)
    .sort((a, b) => a.start_order - b.start_order);

  const pauseSlots: { index: number; entry: Entry }[] = [];
  const pairs: Entry[] = [];
  all.forEach((e, idx) => {
    if (e.kind === "pause") pauseSlots.push({ index: idx, entry: e });
    else pairs.push(e);
  });

  const dayClasses = db.classes
    .filter((c) => c.show_id === klass.show_id && c.show_day_id === klass.show_day_id)
    .sort((a, b) => a.sort_order - b.sort_order);
  const myIdx = dayClasses.findIndex((c) => c.id === classId);
  const prevClass = myIdx > 0 ? dayClasses[myIdx - 1] : null;
  const nextClass = myIdx >= 0 && myIdx < dayClasses.length - 1 ? dayClasses[myIdx + 1] : null;

  const athleteInClass = (cid: string | null | undefined) => {
    if (!cid) return new Set<string>();
    return new Set(
      db.entries
        .filter((e) => e.class_id === cid && e.kind === "pair" && e.athlete_id)
        .map((e) => e.athlete_id as string),
    );
  };
  const inPrev = athleteInClass(prevClass?.id);
  const inNext = athleteInClass(nextClass?.id);

  const zoneFinal = pairs.filter((e) => e.athlete_id && inNext.has(e.athlete_id));
  const zoneInitial = pairs.filter(
    (e) =>
      e.athlete_id &&
      inPrev.has(e.athlete_id) &&
      !inNext.has(e.athlete_id),
  );
  const zoneRest = pairs.filter(
    (e) => !zoneFinal.includes(e) && !zoneInitial.includes(e),
  );

  function maximizeSeparation(list: Entry[]): Entry[] {
    if (list.length <= 2) return shuffleInPlace([...list]);
    const remaining = shuffleInPlace([...list]);
    const out: Entry[] = [];
    while (remaining.length) {
      let bestIdx = 0;
      let bestScore = -Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const cand = remaining[i];
        let score = 0;
        for (let j = 0; j < out.length; j++) {
          const prev = out[out.length - 1 - j];
          const dist = j + 1;
          if (
            cand.athlete_id &&
            prev.athlete_id &&
            cand.athlete_id === prev.athlete_id
          ) {
            score -= 100 / (dist * dist);
          }
          if (
            cand.horse_id &&
            prev.horse_id &&
            cand.horse_id === prev.horse_id
          ) {
            score -= 80 / (dist * dist);
          }
        }
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      out.push(remaining.splice(bestIdx, 1)[0]);
    }
    return out;
  }

  const orderedPairs = [
    ...maximizeSeparation(zoneInitial),
    ...maximizeSeparation(zoneRest),
    ...maximizeSeparation(zoneFinal),
  ];

  const rebuilt: Entry[] = [];
  let pairIdx = 0;
  for (let i = 0; i < all.length; i++) {
    const pause = pauseSlots.find((p) => p.index === i);
    if (pause) rebuilt.push(pause.entry);
    else if (pairIdx < orderedPairs.length) {
      rebuilt.push(orderedPairs[pairIdx++]);
    }
  }
  while (pairIdx < orderedPairs.length) rebuilt.push(orderedPairs[pairIdx++]);

  rebuilt.forEach((e, idx) => {
    const i = db.entries.findIndex((x) => x.id === e.id);
    if (i >= 0) db.entries[i].start_order = idx + 1;
  });
  saveDb(db);
}

export function addLedger(item: Omit<LedgerEntry, "id" | "created_at">) {
  const db = loadDb();
  db.ledger_entries.push({
    ...item,
    id: uid("led"),
    created_at: new Date().toISOString(),
  });
  saveDb(db);
}

export function markLedgerPaid(id: string, paid: boolean) {
  const db = loadDb();
  const i = db.ledger_entries.findIndex((l) => l.id === id);
  if (i >= 0) {
    db.ledger_entries[i].paid_at = paid ? new Date().toISOString() : null;
  }
  saveDb(db);
}

export function togglePublishShow(showId: string, published: boolean) {
  const db = loadDb();
  const i = db.shows.findIndex((s) => s.id === showId);
  if (i >= 0) db.shows[i].is_published = published;
  saveDb(db);
}

export function togglePublishClass(classId: string, published: boolean) {
  const db = loadDb();
  const i = db.classes.findIndex((c) => c.id === classId);
  if (i < 0) return;
  db.classes[i].is_published = published;
  if (!published) db.classes[i].orders_published = false;
  saveDb(db);
}

/**
 * Trae un concurso de Supabase al store local (días + pruebas)
 * para que la ficha admin / crono funcionen con el mismo UUID.
 */
export function upsertShowMirror(input: {
  show: Show;
  days: ShowDay[];
  classes: Array<
    Omit<Class, "orders_published" | "status"> & {
      orders_published?: boolean;
      status?: Class["status"];
    }
  >;
}) {
  const db = loadDb();
  const existing = db.shows.findIndex((s) => s.id === input.show.id);
  if (existing >= 0) db.shows[existing] = { ...db.shows[existing], ...input.show };
  else db.shows.push(input.show);

  if (!db.organizations.some((o) => o.id === input.show.organization_id)) {
    db.organizations.push({
      id: input.show.organization_id,
      name: "Equipo Merino",
      slug: "equipo-merino",
      created_at: new Date().toISOString(),
    });
  }

  for (const day of input.days) {
    const i = db.show_days.findIndex((d) => d.id === day.id);
    if (i >= 0) db.show_days[i] = { ...db.show_days[i], ...day };
    else db.show_days.push(day);
  }

  const localClassCount = db.classes.filter(
    (c) => c.show_id === input.show.id,
  ).length;
  // No pisar pruebas/crono locales: solo importar clases si aún no hay
  if (localClassCount === 0) {
    for (const c of input.classes) {
      db.classes.push({
        ...c,
        status: c.status ?? "scheduled",
        orders_published: c.orders_published ?? !!c.is_published,
      });
    }
  }

  // Azkorra: si llega el UUID fijo sin inscritos locales, sembrar
  if (input.show.slug === AZKORRA_SLUG || input.show.id === AZKORRA_IDS.show) {
    const day1 =
      db.show_days.find((d) => d.id === AZKORRA_IDS.day1) ??
      db.show_days
        .filter((d) => d.show_id === input.show.id)
        .sort((a, b) => a.sort_order - b.sort_order)[0];
    const day2 =
      db.show_days.find((d) => d.id === AZKORRA_IDS.day2) ??
      db.show_days
        .filter((d) => d.show_id === input.show.id)
        .sort((a, b) => a.sort_order - b.sort_order)[1];
    if (day1 && day2) {
      if (localClassCount === 0) {
        ensureCruzadasClass(db, input.show.id, day1.id);
      }
      const classIds = new Set(
        db.classes.filter((c) => c.show_id === input.show.id).map((c) => c.id),
      );
      const hasEntries = db.entries.some((e) => classIds.has(e.class_id));
      if (!hasEntries && classIds.size > 0) {
        seedAzkorraRegistrations(
          db,
          input.show.organization_id,
          input.show.id,
          day1.id,
          day2.id,
        );
      }
    }
  }

  saveDb(db);
  return loadDb().shows.find((s) => s.id === input.show.id) ?? null;
}

export type { Impulsos, ResultStatus };
