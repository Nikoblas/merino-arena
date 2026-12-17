export type Role = "owner" | "admin" | "scorer";
export type ClassStatus = "scheduled" | "live" | "finished";
export type ResultStatus =
  | "pending"
  | "ok"
  | "dns"
  | "ret"
  | "eli"
  | "no_compite"
  | "fuera_de_premio";
export type EntryKind = "pair" | "pause";
export type LedgerKind = "charge" | "payment";

export type Organization = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type Membership = {
  id: string;
  organization_id: string;
  user_id: string;
  role: Role;
};

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  password?: string;
};

export type Club = {
  id: string;
  organization_id: string;
  name: string;
};

export type Athlete = {
  id: string;
  organization_id: string;
  club_id: string | null;
  first_name: string;
  last_name: string;
  license?: string;
};

export type Horse = {
  id: string;
  organization_id: string;
  name: string;
  license?: string;
};

export type Show = {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  venue?: string;
  starts_on?: string;
  ends_on?: string;
  is_published: boolean;
};

export type ShowDay = {
  id: string;
  show_id: string;
  day_date: string;
  label?: string;
  sort_order: number;
};

export type Class = {
  id: string;
  show_id: string;
  show_day_id: string;
  name: string;
  height_cm?: number;
  scheduled_at?: string;
  /** Sale en el programa público. */
  is_published: boolean;
  /** Se puede abrir el detalle (orden / resultados). Opcional en DB actual. */
  orders_published?: boolean;
  status: ClassStatus;
  sort_order: number;
};

export type Entry = {
  id: string;
  class_id: string;
  kind?: EntryKind;
  athlete_id: string | null;
  horse_id: string | null;
  club_id: string | null;
  start_order: number;
  /** Duración de pausa de orden en segundos (solo kind=pause). */
  pause_seconds?: number;
  /** @deprecated Compatibilidad datos antiguos. */
  bib?: number | null;
};

export type ImpulsoMark = {
  id: string;
  at: number;
};

export type ImpulsoPausa = {
  id: string;
  from: number;
  to: number | null;
};

/** JSON del cronómetro (inicios/finales/pausas de reloj). */
export type Impulsos = {
  inicio: ImpulsoMark[];
  final: ImpulsoMark[];
  selInicio: string | null;
  selFinal: string | null;
  pausas: ImpulsoPausa[];
};

export type Result = {
  id: string;
  entry_id: string;
  faults: number;
  /** Tiempo de pista canónico en segundos (3 decimales). */
  time_seconds: number | null;
  /** Ya no se persiste; la clasificación es derivada. */
  rank: number | null;
  status: ResultStatus;
  impulsos: Impulsos | null;
  updated_at: string;
};

export type LedgerEntry = {
  id: string;
  show_id: string;
  athlete_id: string;
  entry_id: string | null;
  concept: string;
  amount_cents: number;
  kind: LedgerKind;
  paid_at: string | null;
  notes?: string;
  created_at: string;
};

export type DemoDb = {
  profiles: Profile[];
  session_user_id: string | null;
  organizations: Organization[];
  memberships: Membership[];
  clubs: Club[];
  athletes: Athlete[];
  horses: Horse[];
  shows: Show[];
  show_days: ShowDay[];
  classes: Class[];
  entries: Entry[];
  results: Result[];
  ledger_entries: LedgerEntry[];
};
