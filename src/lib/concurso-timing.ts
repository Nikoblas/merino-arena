import type { Entry, Impulsos, Result, ResultStatus } from "./types";

export const TERMINAL_STATUSES: ResultStatus[] = [
  "dns",
  "ret",
  "eli",
  "no_compite",
];

export function emptyImpulsos(): Impulsos {
  return {
    inicio: [],
    final: [],
    selInicio: null,
    selFinal: null,
    pausas: [],
  };
}

export function isPauseEntry(entry: Entry): boolean {
  return entry.kind === "pause";
}

export function isTerminalStatus(status: ResultStatus | null | undefined): boolean {
  return !!status && TERMINAL_STATUSES.includes(status);
}

/** Formato canónico: "segundos.mmm" */
export function formatTiempoSegundos(ms: number): string {
  const safe = Math.max(0, ms);
  const secs = safe / 1000;
  return secs.toFixed(3);
}

export function formatTiempoDisplay(seconds: number | null | undefined): string {
  if (seconds == null || Number.isNaN(seconds)) return "—";
  return seconds.toFixed(3);
}

/** Acepta canónico, mm:ss.cc y hh:mm:ss. */
export function parseTiempoAMs(input: string | number | null | undefined): number | null {
  if (input == null || input === "") return null;
  if (typeof input === "number") {
    return Number.isFinite(input) ? Math.round(input * 1000) : null;
  }
  const raw = input.trim().replace(",", ".");
  if (!raw) return null;

  if (/^\d+(\.\d+)?$/.test(raw)) {
    return Math.round(parseFloat(raw) * 1000);
  }

  const parts = raw.split(":").map((p) => p.trim());
  if (parts.length === 2) {
    const m = parseInt(parts[0], 10);
    const s = parseFloat(parts[1]);
    if (Number.isNaN(m) || Number.isNaN(s)) return null;
    return Math.round((m * 60 + s) * 1000);
  }
  if (parts.length === 3) {
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const s = parseFloat(parts[2]);
    if (Number.isNaN(h) || Number.isNaN(m) || Number.isNaN(s)) return null;
    return Math.round((h * 3600 + m * 60 + s) * 1000);
  }
  return null;
}

export function selectedInicio(impulsos: Impulsos | null | undefined): ImpulsoMarkAt | null {
  if (!impulsos?.inicio.length) return null;
  const sel =
    impulsos.inicio.find((i) => i.id === impulsos.selInicio) ??
    impulsos.inicio[impulsos.inicio.length - 1];
  return sel;
}

export function selectedFinal(impulsos: Impulsos | null | undefined): ImpulsoMarkAt | null {
  if (!impulsos?.final.length) return null;
  const sel =
    impulsos.final.find((i) => i.id === impulsos.selFinal) ??
    impulsos.final[impulsos.final.length - 1];
  return sel;
}

type ImpulsoMarkAt = { id: string; at: number };

/** Neto = fin − inicio − pausas acumuladas hasta ese instante. */
export function netoMs(impulsos: Impulsos | null | undefined, nowMs?: number): number | null {
  const ini = selectedInicio(impulsos);
  if (!ini) return null;
  const fin = selectedFinal(impulsos);
  const endAt = fin?.at ?? nowMs ?? null;
  if (endAt == null) return null;

  let pauseMs = 0;
  for (const p of impulsos?.pausas ?? []) {
    const from = Math.max(p.from, ini.at);
    const toRaw = p.to ?? (fin ? fin.at : nowMs ?? null);
    if (toRaw == null) continue;
    const to = Math.min(toRaw, endAt);
    if (to > from) pauseMs += to - from;
  }

  return Math.max(0, endAt - ini.at - pauseMs);
}

export function hasOpenClockPause(impulsos: Impulsos | null | undefined): boolean {
  return !!impulsos?.pausas.some((p) => p.to == null);
}

export function participanteTieneResultado(
  entry: Entry,
  result: Result | null | undefined,
): boolean {
  if (isPauseEntry(entry)) return false;
  if (!result) return false;
  if (isTerminalStatus(result.status)) return true;
  if (result.status === "fuera_de_premio" && result.time_seconds != null) return true;
  if (result.status === "ok" && result.time_seconds != null) return true;
  if (result.time_seconds != null && result.time_seconds >= 0) return true;
  return false;
}

export type ClasificacionRow = {
  entry: Entry;
  result: Result | null | undefined;
};

export function compareClasificacionParticipantes(
  a: ClasificacionRow,
  b: ClasificacionRow,
): number {
  const ra = a.result;
  const rb = b.result;
  const termA = isTerminalStatus(ra?.status);
  const termB = isTerminalStatus(rb?.status);
  if (termA !== termB) return termA ? 1 : -1;

  const faultsA = ra?.faults ?? 9999;
  const faultsB = rb?.faults ?? 9999;
  if (faultsA !== faultsB) return faultsA - faultsB;

  const hasTimeA = ra?.time_seconds != null;
  const hasTimeB = rb?.time_seconds != null;
  if (hasTimeA !== hasTimeB) return hasTimeA ? -1 : 1;
  if (hasTimeA && hasTimeB) {
    const diff = (ra!.time_seconds as number) - (rb!.time_seconds as number);
    if (diff !== 0) return diff;
  }

  return a.entry.start_order - b.entry.start_order;
}

export function rankClasificacion(
  rows: ClasificacionRow[],
): (ClasificacionRow & { place: number })[] {
  const sortable = rows.filter(
    (r) => !isPauseEntry(r.entry) && participanteTieneResultado(r.entry, r.result),
  );
  const sorted = [...sortable].sort(compareClasificacionParticipantes);
  return sorted.map((r, i) => ({ ...r, place: i + 1 }));
}

/** Número de O.S. visible: solo filas que no son pausa. */
export function displayOrdenSalida(entries: Entry[], entryId: string): number | null {
  const ordered = [...entries].sort((a, b) => a.start_order - b.start_order);
  let n = 0;
  for (const e of ordered) {
    if (isPauseEntry(e)) continue;
    n += 1;
    if (e.id === entryId) return n;
  }
  return null;
}

export function pairEntries(entries: Entry[]): Entry[] {
  return entries.filter((e) => !isPauseEntry(e));
}

export function statusLabel(status: ResultStatus | null | undefined): string {
  switch (status) {
    case "ok":
      return "OK";
    case "dns":
      return "DNS";
    case "ret":
      return "RET";
    case "eli":
      return "ELI";
    case "no_compite":
      return "NC";
    case "fuera_de_premio":
      return "FP";
    case "pending":
      return "";
    default:
      return "";
  }
}

export function newImpulsoId(): string {
  return `imp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
