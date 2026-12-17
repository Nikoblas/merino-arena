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

const KEY = "merino-arena-demo-v1";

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

function seedIfEmpty(db: DemoDb): DemoDb {
  if (db.organizations.length > 0) return db;
  const userId = uid("user");
  const orgId = uid("org");
  const clubId = uid("club");
  const a1 = uid("ath");
  const a2 = uid("ath");
  const h1 = uid("hor");
  const h2 = uid("hor");
  const showId = uid("show");
  const dayId = uid("day");
  const classId = uid("class");
  const e1 = uid("ent");
  const e2 = uid("ent");

  db.profiles.push({
    id: userId,
    email: "demo@equipomerino.com",
    full_name: "Organizador Demo",
  });
  db.session_user_id = userId;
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
  db.clubs.push({ id: clubId, organization_id: orgId, name: "CH Merino" });
  db.athletes.push(
    {
      id: a1,
      organization_id: orgId,
      club_id: clubId,
      first_name: "Ana",
      last_name: "García",
    },
    {
      id: a2,
      organization_id: orgId,
      club_id: clubId,
      first_name: "Luis",
      last_name: "Pérez",
    },
  );
  db.horses.push(
    { id: h1, organization_id: orgId, name: "Quimera" },
    { id: h2, organization_id: orgId, name: "Tornado" },
  );
  db.shows.push({
    id: showId,
    organization_id: orgId,
    name: "Trofeo Merino Arena",
    slug: "trofeo-merino-arena",
    venue: "Pista principal",
    starts_on: new Date().toISOString().slice(0, 10),
    ends_on: new Date().toISOString().slice(0, 10),
    is_published: true,
  });
  db.show_days.push({
    id: dayId,
    show_id: showId,
    day_date: new Date().toISOString().slice(0, 10),
    label: "Día 1",
    sort_order: 0,
  });
  db.classes.push({
    id: classId,
    show_id: showId,
    show_day_id: dayId,
    name: "1.20 CSI",
    height_cm: 120,
    is_published: true,
    status: "scheduled",
    sort_order: 0,
  });
  db.entries.push(
    {
      id: e1,
      class_id: classId,
      athlete_id: a1,
      horse_id: h1,
      club_id: clubId,
      start_order: 1,
      bib: 1,
    },
    {
      id: e2,
      class_id: classId,
      athlete_id: a2,
      horse_id: h2,
      club_id: clubId,
      start_order: 2,
      bib: 2,
    },
  );
  db.results.push(
    {
      id: uid("res"),
      entry_id: e1,
      faults: 0,
      time_seconds: null,
      rank: null,
      status: "pending",
      updated_at: new Date().toISOString(),
    },
    {
      id: uid("res"),
      entry_id: e2,
      faults: 0,
      time_seconds: null,
      rank: null,
      status: "pending",
      updated_at: new Date().toISOString(),
    },
  );
  db.ledger_entries.push({
    id: uid("led"),
    show_id: showId,
    athlete_id: a1,
    entry_id: e1,
    concept: "Inscripción 1.20",
    amount_cents: 4500,
    kind: "charge",
    paid_at: null,
    created_at: new Date().toISOString(),
  });
  return db;
}

export function loadDb(): DemoDb {
  if (typeof window === "undefined") return emptyDb();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const seeded = seedIfEmpty(emptyDb());
      saveDb(seeded);
      return seeded;
    }
    return seedIfEmpty(JSON.parse(raw) as DemoDb);
  } catch {
    const seeded = seedIfEmpty(emptyDb());
    saveDb(seeded);
    return seeded;
  }
}

export function saveDb(db: DemoDb) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(db));
  window.dispatchEvent(new Event("merino-db"));
}

export function resetDemo() {
  localStorage.removeItem(KEY);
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
    () => loadDb(),
    () => emptyDb(),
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

export function demoLogin(email: string) {
  const db = loadDb();
  let profile = db.profiles.find(
    (p) => p.email.toLowerCase() === email.toLowerCase(),
  );
  if (!profile) {
    const userId = uid("user");
    profile = { id: userId, email, full_name: email.split("@")[0] };
    db.profiles.push(profile);
    if (db.organizations[0]) {
      db.memberships.push({
        id: uid("mem"),
        organization_id: db.organizations[0].id,
        user_id: userId,
        role: "admin",
      });
    }
  }
  db.session_user_id = profile.id;
  saveDb(db);
  return profile;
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
