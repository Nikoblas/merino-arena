"use client";

import { useSyncExternalStore } from "react";
import { uid, slugify } from "./id";
import type {
  Athlete,
  Class,
  Club,
  DemoDb,
  Entry,
  Horse,
  LedgerEntry,
  Organization,
  Result,
  Show,
  ShowDay,
} from "./types";

const KEY = "merino-arena-demo-v4";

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
      status: "scheduled",
      sort_order: i,
    });
  });
}

/** Seed based on Equipe show 76340, moved to 19–20 Dec 2026. */
function seedIfEmpty(db: DemoDb): DemoDb {
  if (db.organizations.length > 0) return db;
  const userId = uid("user");
  const orgId = uid("org");
  const clubId = uid("club");
  const showId = uid("show");
  const day1Id = uid("day");
  const day2Id = uid("day");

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
    name: "Jumping Azkorra Iurreta – CSA*",
    slug: "jumping-azkorra-iurreta-2026",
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

  // Solo pruebas abiertas (sin ponis / campeonatos)
  addDayClasses(db, showId, day1Id, [
    {
      name: "03 · 0,50 m - Acc. sin desempate 238.2.1",
      height_cm: 50,
      scheduled_at: "2026-12-19T14:25:00",
    },
    {
      name: "05 · 0,70 m - Acc. sin desempate 238.2.1",
      height_cm: 70,
      scheduled_at: "2026-12-19T14:45:00",
    },
    {
      name: "07 · 0,80 m - Acc. sin desempate 238.2.1",
      height_cm: 80,
      scheduled_at: "2026-12-19T15:25:00",
    },
    {
      name: "10 · 1,00 m - Acc. sin desempate 238.2.1",
      height_cm: 100,
      scheduled_at: "2026-12-19T16:20:00",
    },
    {
      name: "13 · 1,10 m - Acc. sin desempate 238.2.1",
      height_cm: 110,
      scheduled_at: "2026-12-19T17:00:00",
    },
  ]);

  addDayClasses(db, showId, day2Id, [
    {
      name: "16 · 0,50 m - Acc. sin desempate 238.2.1",
      height_cm: 50,
      scheduled_at: "2026-12-20T10:30:00",
    },
    {
      name: "18 · 0,70 m - Acc. sin desempate 238.2.1",
      height_cm: 70,
      scheduled_at: "2026-12-20T11:00:00",
    },
    {
      name: "20 · 0,80 m - Acc. sin desempate 238.2.1",
      height_cm: 80,
      scheduled_at: "2026-12-20T11:35:00",
    },
    {
      name: "23 · 1,00 m - Acc. sin desempate 238.2.1",
      height_cm: 100,
      scheduled_at: "2026-12-20T12:25:00",
    },
    {
      name: "26 · 1,10 m - Acc. sin desempate 238.2.1",
      height_cm: 110,
      scheduled_at: "2026-12-20T13:25:00",
    },
  ]);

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
      const seeded = seedIfEmpty(emptyDb());
      persistQuiet(seeded);
      return seeded;
    }
    const parsed = seedIfEmpty(JSON.parse(raw) as DemoDb);
    if (JSON.stringify(parsed) !== raw) {
      persistQuiet(parsed);
      return parsed;
    }
    cachedRaw = raw;
    cachedDb = parsed;
    return parsed;
  } catch {
    const seeded = seedIfEmpty(emptyDb());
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
  const seeded = seedIfEmpty(emptyDb());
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

export function addClass(item: Omit<Class, "id" | "status"> & { status?: Class["status"] }) {
  const db = loadDb();
  db.classes.push({
    ...item,
    id: uid("class"),
    status: item.status ?? "scheduled",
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

export function addEntry(item: Omit<Entry, "id">) {
  const db = loadDb();
  const id = uid("ent");
  db.entries.push({ ...item, id });
  db.results.push({
    id: uid("res"),
    entry_id: id,
    faults: 0,
    time_seconds: null,
    rank: null,
    status: "pending",
    updated_at: new Date().toISOString(),
  });
  saveDb(db);
}

export function saveResult(
  entryId: string,
  patch: Partial<Pick<Result, "faults" | "time_seconds" | "status" | "rank">>,
) {
  const db = loadDb();
  const i = db.results.findIndex((r) => r.entry_id === entryId);
  if (i >= 0) {
    db.results[i] = {
      ...db.results[i],
      ...patch,
      updated_at: new Date().toISOString(),
    };
  }
  recalculateRanks(db, entryId);
  saveDb(db);
}

function recalculateRanks(db: DemoDb, entryId: string) {
  const entry = db.entries.find((e) => e.id === entryId);
  if (!entry) return;
  const classEntries = db.entries.filter((e) => e.class_id === entry.class_id);
  const ranked = classEntries
    .map((e) => db.results.find((r) => r.entry_id === e.id)!)
    .filter((r) => r && r.status === "ok" && r.time_seconds != null)
    .sort((a, b) => {
      if (a.faults !== b.faults) return a.faults - b.faults;
      return (a.time_seconds ?? 0) - (b.time_seconds ?? 0);
    });
  ranked.forEach((r, idx) => {
    const i = db.results.findIndex((x) => x.id === r.id);
    if (i >= 0) db.results[i].rank = idx + 1;
  });
}

export function setClassStatus(classId: string, status: Class["status"]) {
  const db = loadDb();
  const i = db.classes.findIndex((c) => c.id === classId);
  if (i >= 0) db.classes[i].status = status;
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
  if (i >= 0) db.classes[i].is_published = published;
  saveDb(db);
}
