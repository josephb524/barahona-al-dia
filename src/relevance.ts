// Keyword prefilter for "filter" feeds, the sensitive-story flag, and place detection.
// The prefilter only decides what is worth sending to triage; the LLM makes the final call.

/** Municipios and distritos municipales of Barahona province (official names). */
export const PLACES = [
  "Barahona",
  "Santa Cruz de Barahona",
  "Cabral",
  "El Peñón",
  "Enriquillo",
  "Fundación",
  "Jaquimeyes",
  "La Ciénaga",
  "Las Salinas",
  "Paraíso",
  "Polo",
  "Vicente Noble",
  // distritos municipales
  "Arroyo Dulce",
  "Bahoruco",
  "Canoa",
  "El Cachón",
  "Fondo Negro",
  "La Guázara",
  "Los Patos",
  "Palo Alto",
  "Pescadería",
  "Quita Coraza",
  "Villa Central",
] as const;

// Names that are unambiguous on their own.
const STRONG = [
  "Barahona", "barahonero", "barahonera", "barahoneros", "barahoneras",
  "Vicente Noble", "Jaquimeyes", "Villa Central", "Pescadería", "Fondo Negro",
  "Quita Coraza", "Arroyo Dulce", "El Cachón", "La Guázara", "Los Patos",
];

// Names that collide with common words, surnames or other places. They count only
// when written with a capital letter and not inside a known collision.
const WEAK = ["Cabral", "Enriquillo", "Fundación", "Paraíso", "Polo", "Canoa", "Las Salinas", "La Ciénaga", "Palo Alto", "El Peñón", "Bahoruco"];
const COLLISIONS: RegExp[] = [
  /Cabral y Báez/g, // hospital in Santiago
  /Fundación\s+[A-ZÁÉÍÓÚÑ][\p{L}]+/gu, // "Fundación Popular", "Fundación X": an organisation
  /\b(?:Lago|lago)\s+Enriquillo/g, // the lake is in Independencia / Bahoruco
  /Polo\s+(?:Norte|Sur|Ralph)/g,
];

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const strongRe = new RegExp(`(?<![\\p{L}])(?:${STRONG.map(escapeRe).join("|")})(?![\\p{L}])`, "iu");
const weakRe = new RegExp(`(?<![\\p{L}])(?:${WEAK.map(escapeRe).join("|")})(?![\\p{L}])`, "u");

/** True when the text plausibly mentions Barahona province. */
export function mentionsBarahona(text: string): boolean {
  if (strongRe.test(text)) return true;
  let cleaned = text;
  for (const re of COLLISIONS) cleaned = cleaned.replace(re, " ");
  return weakRe.test(cleaned);
}

/** The first Barahona place named in the text, for the generic sensitive row. */
export function firstPlace(text: string): string {
  let best: { place: string; index: number } | null = null;
  for (const place of PLACES) {
    if (place === "Barahona" || place === "Santa Cruz de Barahona") continue;
    const m = new RegExp(`(?<![\\p{L}])${escapeRe(place)}(?![\\p{L}])`, "u").exec(text);
    if (m && (!best || m.index < best.index)) best = { place, index: m.index };
  }
  return best?.place ?? "Barahona";
}

// Sensitive stories never carry a person's name in our text, and their fallback row never
// shows the outlet's headline. Sexual crimes always count; a minor counts when the story
// is also about harm or a crime ("kits escolares a niños afectados" alone does not).
const SEXUAL: RegExp[] = [
  /violaci[oó]n/i,
  /(?<![\p{L}])violad[oa]s?(?![\p{L}])/iu,
  /abuso sexual/i,
  /agresi[oó]n sexual/i,
  /(?<![\p{L}])incesto(?![\p{L}])/iu,
  /(?<![\p{L}])estupro(?![\p{L}])/iu,
  /trata de personas/i,
  /explotaci[oó]n sexual/i,
];
const MINOR: RegExp[] = [
  /menor(?:es)? de edad/i,
  /(?<![\p{L}])niñ[oa]s?(?![\p{L}])/iu,
  /(?<![\p{L}])adolescentes?(?![\p{L}])/iu,
  /(?<![\p{L}])de (?:[1-9]|1[0-7]) años/iu,
  /(?<![\p{L}])(?:bebé|bebe|infante|lactante|recién nacid[oa])(?![\p{L}])/iu,
];
const HARM =
  /(?<![\p{L}])(?:muert|muere|murió|fallec|herid|abus|agred|agresi|maltrat|violen|asesin|homicid|ahog|secuestr|desaparec|accident|atropell|arrest|apres|detenid|acusad|imputad|denunci|golpe|disparo|bala|quemad)/iu;

export function isSensitive(text: string): boolean {
  if (SEXUAL.some((re) => re.test(text))) return true;
  return MINOR.some((re) => re.test(text)) && HARM.test(text);
}
