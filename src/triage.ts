// Triage: one LLM call decides, for each new candidate, whether it is Barahona news,
// its category, and whether it covers the same event as a recent story (or as an
// earlier candidate in the same batch). Items are referred to by short labels (C1, S1)
// and mapped back in code; the model never copies URLs or ids.
import { z } from "zod";
import type { FeedItem } from "./feeds.js";
import { digitizeNumberWords, nameSpans, norm, numberMentions } from "./guards.js";
import type { LlmClient, Usage } from "./llm/fireworks.js";
import { PLACES } from "./relevance.js";
import { CATEGORIES, type Category, type Story } from "./store.js";

export type Decision = {
  relevant: boolean;
  category: Category;
  /** Story id or candidate URL this candidate duplicates (after the merge guard). */
  sameAs: { kind: "story"; id: string } | { kind: "candidate"; url: string } | null;
};

const TriageSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      relevant: z.boolean(),
      category: z.string().nullish(),
      same_as: z.string().nullish(),
    }),
  ),
});

const SYSTEM = `Eres el editor de "Barahona al Día", un sitio con noticias SOLO de la provincia Barahona, República Dominicana.
Municipios: Santa Cruz de Barahona, Cabral, El Peñón, Enriquillo, Fundación, Jaquimeyes, La Ciénaga, Las Salinas, Paraíso, Polo, Vicente Noble. Distritos municipales: Arroyo Dulce, Bahoruco, Canoa, El Cachón, Fondo Negro, La Guázara, Los Patos, Palo Alto, Pescadería, Quita Coraza, Villa Central.

Para cada candidato decide:
1. "relevant": true solo si la noticia ocurre en la provincia Barahona o trata específicamente de ella o de su gente (por ejemplo, un barahonero reconocido en otro lugar, o una medida nacional que nombra a Barahona de forma concreta). false para noticias nacionales o de otras provincias que no tratan de Barahona, para "Barahona" o "Cabral" como apellido de una persona, para el Hospital Cabral y Báez (Santiago), y para el Lago Enriquillo o la "Región Enriquillo" cuando no involucran a la provincia Barahona.
2. "category": una de ${CATEGORIES.map((c) => `"${c}"`).join(", ")}. Sucesos = crímenes, accidentes, incendios, muertes violentas, arrestos y operativos policiales.
3. "same_as": la etiqueta (S# o un C# anterior) de una historia que cubre EXACTAMENTE el mismo hecho concreto (el mismo incidente, acto o anuncio), no solo el mismo tema; si no, null.

Responde solo con JSON: {"items":[{"id":"C1","relevant":true,"category":"Salud","same_as":null}]} con un elemento por cada candidato.`;

function clip(s: string, n: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
}

export function buildTriagePrompt(candidates: FeedItem[], recent: Story[]): string {
  const lines: string[] = ["CANDIDATOS:"];
  candidates.forEach((c, i) => {
    lines.push(`C${i + 1} | ${c.outlet} | ${c.publishedAt.slice(0, 10)} | ${clip(c.title, 220)}`);
    if (c.text) lines.push(`   ${clip(c.text, 420)}`);
  });
  lines.push("", "HISTORIAS RECIENTES (últimas 48 horas):");
  if (recent.length === 0) lines.push("(ninguna)");
  recent.forEach((s, i) => {
    const title = s.headline ?? s.sources.find((x) => x.title)?.title ?? `${s.category} en ${s.place}`;
    lines.push(`S${i + 1} | ${s.publishedAt.slice(0, 10)} | ${s.category} | ${clip(title, 200)}`);
  });
  return lines.join("\n");
}

// ---------------------------------------------------------------- merge guard

const PLACE_SET = new Set(PLACES.map((p) => norm(p)));

/** The specifics of a text: person/organisation names, numbers and places (minus Barahona). */
export function specifics(text: string): { names: Set<string>; numbers: Set<string>; places: Set<string> } {
  const names = new Set<string>();
  const places = new Set<string>();
  for (const span of nameSpans(text)) {
    const key = span.words.join(" ");
    if (key === "barahona" || span.words.length === 0) continue;
    if (PLACE_SET.has(key)) places.add(key);
    else if (span.words.length >= 2) names.add(key);
  }
  for (const p of PLACE_SET) if (p !== "barahona" && ` ${norm(text)} `.includes(` ${p} `)) places.add(p);
  const numbers = new Set<string>();
  for (const m of numberMentions(digitizeNumberWords(norm(text)))) {
    if (m.kind === "date") continue; // dates are shared by unrelated stories on the same day
    if (m.kind === "time") continue;
    for (const v of m.values) if (v >= 2 && !(v >= 1990 && v <= 2100)) numbers.add(String(v));
  }
  return { names, numbers, places };
}

function overlapCount(a: ReturnType<typeof specifics>, b: ReturnType<typeof specifics>): number {
  let n = 0;
  for (const x of a.names) if (b.names.has(x)) n++;
  for (const x of a.numbers) if (b.numbers.has(x)) n++;
  for (const x of a.places) if (b.places.has(x)) n++;
  return n;
}

/**
 * A merge the model proposed is accepted only within 48 hours and when the two share
 * a specific (a name, a number, or a place other than Barahona); Sucesos need two.
 */
export function mergeAllowed(aText: string, aDate: string, bText: string, bDate: string, category: Category): boolean {
  if (Math.abs(Date.parse(aDate) - Date.parse(bDate)) > 48 * 3600_000) return false;
  const shared = overlapCount(specifics(aText), specifics(bText));
  return shared >= (category === "Sucesos" ? 2 : 1);
}

function storyText(s: Story): string {
  return [s.headline ?? "", s.summary ?? "", ...s.sources.map((x) => x.title)].join("\n");
}

export async function triage(
  client: LlmClient,
  candidates: FeedItem[],
  recent: Story[],
  deadline: AbortSignal,
): Promise<{ decisions: Map<string, Decision>; usage: Usage[] }> {
  const decisions = new Map<string, Decision>();
  const usage: Usage[] = [];
  const CHUNK = 30;
  for (let start = 0; start < candidates.length; start += CHUNK) {
    const chunk = candidates.slice(start, start + CHUNK);
    const { data, usage: u } = await client.chatJson({
      system: SYSTEM,
      user: buildTriagePrompt(chunk, recent),
      schema: TriageSchema,
      maxTokens: 120 + chunk.length * 60,
      temperature: 0,
      deadline,
    });
    usage.push(u);
    const byLabel = new Map(data.items.map((x) => [x.id.trim().toUpperCase(), x]));
    chunk.forEach((c, i) => {
      const d = byLabel.get(`C${i + 1}`);
      if (!d) return; // not answered: stays unseen and is retried next run
      const category = (CATEGORIES as readonly string[]).includes(d.category ?? "") ? (d.category as Category) : "Comunidad";
      let sameAs: Decision["sameAs"] = null;
      const label = d.same_as?.trim().toUpperCase() ?? "";
      const cText = `${c.title}\n${c.text}`;
      if (/^S\d+$/.test(label)) {
        const s = recent[Number(label.slice(1)) - 1];
        if (s && mergeAllowed(cText, c.publishedAt, storyText(s), s.publishedAt, category)) sameAs = { kind: "story", id: s.id };
      } else if (/^C\d+$/.test(label)) {
        const j = Number(label.slice(1)) - 1;
        const other = chunk[j];
        if (other && j < i && mergeAllowed(cText, c.publishedAt, `${other.title}\n${other.text}`, other.publishedAt, category)) {
          sameAs = { kind: "candidate", url: other.url };
        }
      }
      decisions.set(c.url, { relevant: d.relevant, category, sameAs });
    });
  }
  return { decisions, usage };
}
