/**
 * Inscripciones Jumping Azkorra Iurreta 19–20 dic 2026.
 * height_cm 0 = Cruzadas. days: sat = 19, sun = 20.
 */
export type AzkorraReg = {
  club: string;
  athlete: string;
  horse: string;
  height_cm: number;
  days: ("sat" | "sun")[];
};

export const AZKORRA_CLUBS = [
  "SDU",
  "Lucia & Alejandro",
  "Burtotxa",
  "Gaubea",
  "Zelai Alai",
] as const;

/** Prueba extra (solo sábado) para cruzadas. */
export const AZKORRA_CRUZADAS = {
  name: "Cruzadas - Acc. sin desempate",
  height_cm: 0,
  scheduled_at_sat: "2026-12-19T14:00:00",
} as const;

export const AZKORRA_REGISTRATIONS: AzkorraReg[] = [
  // ——— SDU (ambos días; no indicaron restricción) ———
  { club: "SDU", athlete: "Alexia Álvarez Acosta", horse: "Belle de Nuit", height_cm: 50, days: ["sat", "sun"] },
  { club: "SDU", athlete: "Izadi Bilbao Madariaga", horse: "Isko", height_cm: 50, days: ["sat", "sun"] },
  { club: "SDU", athlete: "Aratz Espinosa Lumbreras", horse: "Isko", height_cm: 80, days: ["sat", "sun"] },
  { club: "SDU", athlete: "Haizea Bilbao Madariaga", horse: "Milla", height_cm: 80, days: ["sat", "sun"] },
  { club: "SDU", athlete: "Andrea Jiménez Quintas", horse: "Flaminka de la ronde", height_cm: 80, days: ["sat", "sun"] },
  { club: "SDU", athlete: "Irati Elustondo Díaz", horse: "Luna", height_cm: 100, days: ["sat", "sun"] },
  { club: "SDU", athlete: "Sonia Sánchez Herrera", horse: "Av Dourick", height_cm: 110, days: ["sat", "sun"] },
  { club: "SDU", athlete: "Izaro Pérez Fuentes", horse: "Kalima", height_cm: 100, days: ["sat", "sun"] },

  // ——— Lucia & Alejandro (solo sábado) ———
  { club: "Lucia & Alejandro", athlete: "Malén Astorkitza Atutxa", horse: "Laga", height_cm: 100, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Jare Santamaría Hernández", horse: "Jape", height_cm: 80, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Irene Andres Ansotegi", horse: "Batman", height_cm: 50, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Alazne Ruiz Barrasa", horse: "Batman", height_cm: 50, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Uxue Arribas Dominguez", horse: "Fadia", height_cm: 50, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Shannon Estévez Mesa", horse: "Fadia", height_cm: 50, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Naia Puentes Ruiz", horse: "Brujo", height_cm: 50, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Igone Calderón Garcia", horse: "Batman", height_cm: 70, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Laida Soto Urcelay", horse: "Fadia", height_cm: 70, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Haizea Berecibar Moralejo", horse: "Gorri", height_cm: 70, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Ainhize Camiruaga Macias", horse: "Gorri", height_cm: 70, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Ylenia Salazar Vázquez", horse: "Jade", height_cm: 0, days: ["sat"] },
  { club: "Lucia & Alejandro", athlete: "Azahara Calvo Isasi", horse: "Brujo", height_cm: 0, days: ["sat"] },

  // ——— Burtotxa (solo domingo) ———
  { club: "Burtotxa", athlete: "Alejandro de Toro", horse: "Toloño", height_cm: 50, days: ["sun"] },
  { club: "Burtotxa", athlete: "Uxue Plaza", horse: "Porrotx", height_cm: 50, days: ["sun"] },
  { club: "Burtotxa", athlete: "Naroa Delgado", horse: "Porrotx", height_cm: 50, days: ["sun"] },
  { club: "Burtotxa", athlete: "Uxue Plaza", horse: "Porrotx", height_cm: 70, days: ["sun"] },
  { club: "Burtotxa", athlete: "Alejandro de Toro", horse: "Toloño", height_cm: 70, days: ["sun"] },

  // ——— Gaubea (solo sábado) ———
  { club: "Gaubea", athlete: "Jade Estévez", horse: "Valentino", height_cm: 50, days: ["sat"] },
  { club: "Gaubea", athlete: "Jade Estévez", horse: "Valentino", height_cm: 70, days: ["sat"] },
  { club: "Gaubea", athlete: "Amelia Plamadeala", horse: "Ada", height_cm: 50, days: ["sat"] },
  { club: "Gaubea", athlete: "Amelia Plamadeala", horse: "Ada", height_cm: 70, days: ["sat"] },
  { club: "Gaubea", athlete: "Naomi Puras", horse: "Maya", height_cm: 50, days: ["sat"] },
  { club: "Gaubea", athlete: "Naomi Puras", horse: "Maya", height_cm: 70, days: ["sat"] },
  { club: "Gaubea", athlete: "Aroa Iñiguez", horse: "Toffe", height_cm: 50, days: ["sat"] },
  { club: "Gaubea", athlete: "Haizea Mtz de san Vicente", horse: "Lua", height_cm: 50, days: ["sat"] },
  { club: "Gaubea", athlete: "Haizea Mtz de san Vicente", horse: "Lua", height_cm: 80, days: ["sat"] },
  { club: "Gaubea", athlete: "Noelia", horse: "Peters", height_cm: 70, days: ["sat"] },
  { club: "Gaubea", athlete: "Noelia", horse: "Peters", height_cm: 100, days: ["sat"] },

  // ——— Zelai Alai (ambos días salvo indicación) ———
  { club: "Zelai Alai", athlete: "Darya Marey Soto Infante", horse: "Por confirmar", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Nerea Uriarte", horse: "Menut", height_cm: 70, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Izar Egaña", horse: "Fovad", height_cm: 50, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Ariane Molina", horse: "Luna", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Lea Alberdi", horse: "Blacky", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Laia Pujana", horse: "Pepel", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Ariane Garcia", horse: "Single", height_cm: 70, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Nahia Gómez Coronado", horse: "Fovad", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Unax Elexpe", horse: "Ilargi", height_cm: 50, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Unax Elexpe", horse: "Single", height_cm: 70, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Jon Crespo", horse: "Hodei", height_cm: 70, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Alba Gastaka", horse: "Menut", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Mirari Martín", horse: "Hodei", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Paule Arroyo", horse: "Single", height_cm: 50, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Olaia Calvo", horse: "Hodei", height_cm: 80, days: ["sun"] },
  { club: "Zelai Alai", athlete: "Elaia Ezenarro", horse: "Luna", height_cm: 70, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "June Gonzalez", horse: "Menut", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Uxue Ormaetxea", horse: "Pepel", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Maindi Ormaetxea", horse: "Blacky", height_cm: 80, days: ["sat", "sun"] },
  { club: "Zelai Alai", athlete: "Jare H.", horse: "Fovad", height_cm: 70, days: ["sat", "sun"] },
];

export function splitAthleteName(full: string): {
  first_name: string;
  last_name: string;
} {
  const parts = full.trim().replace(/\s+/g, " ").split(" ");
  if (parts.length === 1) return { first_name: parts[0], last_name: "-" };
  return { first_name: parts[0], last_name: parts.slice(1).join(" ") };
}

export function normalizeHorseKey(name: string) {
  return name.trim().toLowerCase();
}

export function normalizeAthleteKey(name: string) {
  return name.trim().toLowerCase();
}
