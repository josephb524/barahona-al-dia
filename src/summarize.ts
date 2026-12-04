// Writes our own headline and short summary for a story, then runs the fact guards.
// One retry with the violations listed; if it still fails, the caller marks the story
// guard_failed and it is shown as headline + links only.
import { z } from "zod";
import { checkFacts, type SourceDoc, type Violation } from "./guards.js";
import type { LlmClient, Usage } from "./llm/fireworks.js";
import type { Category } from "./store.js";

const OutSchema = z.object({
  headline: z.string().min(8).max(160),
  summary: z.string().min(40).max(1000),
});

const SYSTEM = `Eres redactor de "Barahona al Día", un sitio de noticias de la provincia Barahona, República Dominicana. Escribes resúmenes breves y neutrales usando SOLO los hechos de las fuentes que se te dan.

Reglas:
1. Escribe un titular propio (máximo 100 caracteres), informativo y sin sensacionalismo, y un resumen de 2 a 4 oraciones (máximo 90 palabras).
2. Usa solo hechos que aparezcan en las fuentes. No agregues contexto, cifras, fechas, nombres, cargos, lugares ni causas que no estén en ellas. No redondees ni sumes cifras. No conviertas "este lunes" en una fecha.
3. Escribe con tus propias palabras: no copies más de 8 palabras seguidas de las fuentes, salvo una cita textual breve entre comillas, que debe ser exacta.
4. Atribuye la información: "según la Policía", "según Diario Libre", "informó el Ministerio de Salud".
5. Si las fuentes no coinciden en una cifra o dato, menciona ambas versiones con su fuente.
6. Presunción de inocencia: usa "presunto", "acusado" o "señalado como". Nunca afirmes que alguien cometió un delito si las fuentes no informan una condena.
7. Nunca nombres a menores de edad ni a víctimas de delitos sexuales.
8. Escribe los nombres propios exactamente como aparecen en las fuentes, con mayúsculas normales (no todo en mayúsculas).
9. Sin opiniones, adjetivos valorativos, signos de exclamación ni llamadas a la acción.

Responde solo con JSON: {"headline": "...", "summary": "..."}`;

export type SummaryInput = {
  category: Category;
  sensitive: boolean;
  sources: SourceDoc[];
  /** Previously published (already checked) text, when a new outlet joined the story. */
  previous?: { headline: string; summary: string };
};

export type SummaryResult =
  | { ok: true; headline: string; summary: string; usage: Usage[] }
  | { ok: false; violations: Violation[]; usage: Usage[] };

export function buildSummaryPrompt(input: SummaryInput): string {
  const lines: string[] = [`Categoría: ${input.category}`];
  if (input.sensitive) {
    lines.push(
      "IMPORTANTE: esta noticia involucra a un menor de edad o un delito sexual. No incluyas ningún nombre de persona ni apodo, ni en el titular ni en el resumen. Menciona solo instituciones y lugares.",
    );
  } else if (input.category === "Sucesos") {
    lines.push("El titular no debe incluir nombres de personas.");
  }
  if (input.previous) {
    lines.push(
      "",
      "RESUMEN PUBLICADO (ya verificado):",
      `Titular: ${input.previous.headline}`,
      `Resumen: ${input.previous.summary}`,
      "",
      "Actualiza el titular y el resumen incorporando lo que aportan las fuentes nuevas.",
    );
  }
  lines.push("", "FUENTES:");
  input.sources.forEach((s, i) => {
    lines.push(`[F${i + 1}] ${s.outlet} — Título: ${s.title || "(sin título)"}`);
    lines.push(`Texto: ${s.text ? s.text.slice(0, 3500) : "(solo el título)"}`, "");
  });
  return lines.join("\n");
}

function describe(v: Violation): string {
  switch (v.kind) {
    case "name":
      return `Nombre que no aparece en las fuentes: «${v.text}». Quítalo o escríbelo exactamente como en las fuentes.`;
    case "number":
      return `Cifra, fecha u hora que no aparece igual en las fuentes: «${v.text}».`;
    case "quote":
      return `Cita que no es textual: «${v.text}». Quítala o cópiala exacta.`;
    case "guilt":
      return `Palabra que atribuye culpa sin que las fuentes la usen: «${v.text}». Usa "presunto" o "acusado".`;
    case "copy":
      return `Copiaste demasiadas palabras seguidas de una fuente: «${v.text}». Redáctalo con tus palabras.`;
    case "sensitive":
      return `Este texto no puede incluir nombres de personas: «${v.text}».`;
  }
}

export async function summarize(client: LlmClient, input: SummaryInput, deadline: AbortSignal): Promise<SummaryResult> {
  const usage: Usage[] = [];
  // The previous published text counts as a source: it was already checked.
  const checkSources: SourceDoc[] = input.previous
    ? [{ outlet: "", title: input.previous.headline, text: input.previous.summary }, ...input.sources]
    : input.sources;
  const opts = { sensitive: input.sensitive, category: input.category };
  const user = buildSummaryPrompt(input);

  const first = await client.chatJson({ system: SYSTEM, user, schema: OutSchema, maxTokens: 700, temperature: 0.3, deadline });
  usage.push(first.usage);
  const v1 = checkFacts(first.data, checkSources, undefined, opts);
  if (v1.length === 0) return { ok: true, ...tidy(first.data), usage };

  const retryUser = `${user}\n\nTu respuesta anterior:\n${JSON.stringify(first.data)}\n\nTenía estos problemas:\n${v1
    .map((v) => `- ${describe(v)}`)
    .join("\n")}\n\nCorrígelos y responde solo con el JSON.`;
  const second = await client.chatJson({ system: SYSTEM, user: retryUser, schema: OutSchema, maxTokens: 700, temperature: 0.2, deadline });
  usage.push(second.usage);
  const v2 = checkFacts(second.data, checkSources, undefined, opts);
  if (v2.length === 0) return { ok: true, ...tidy(second.data), usage };
  return { ok: false, violations: v2, usage };
}

function tidy(o: { headline: string; summary: string }): { headline: string; summary: string } {
  return {
    headline: o.headline.replace(/\s+/g, " ").replace(/[.。]\s*$/, "").trim(),
    summary: o.summary.replace(/\s+/g, " ").trim(),
  };
}
