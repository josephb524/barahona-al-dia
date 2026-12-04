// Fact guards for AI-written headlines and summaries.
// checkFacts is pure: it compares our text against the source texts and returns every
// violation found. An empty list means the text may be published.
//
// Rules (see CLAUDE.md for the reasoning):
//  - name:      every capitalized span must appear in a source (one leading common word
//               may be dropped), or be an in-order subsequence of one name in one source,
//               or match an alias (PN ↔ Policía Nacional).
//  - number:    every number is compared by value; money keeps its currency; dates are
//               compared as (day, month); times across 12/24-hour forms.
//  - quote:     quoted text must appear in a source.
//  - guilt:     guilt words need the same root in a source (presumption of innocence).
//  - copy:      12+ consecutive words copied from a source (outside quotes) fail.
//  - sensitive: no person-like names in sensitive stories, or in Sucesos headlines.
import { PLACES } from "./relevance.js";

export type ViolationKind = "name" | "number" | "quote" | "guilt" | "copy" | "sensitive";
export type Violation = { kind: ViolationKind; text: string };
export type SourceDoc = { outlet: string; title: string; text: string };
export type Lexicons = { aliases: Record<string, string[]> };
export type CheckOptions = { sensitive?: boolean; category?: string };

export const DEFAULT_ALIASES: Record<string, string[]> = {
  PN: ["Policía Nacional"],
  MP: ["Ministerio Público"],
  DNCD: ["Dirección Nacional de Control de Drogas"],
  DICRIM: ["Departamento de Investigaciones Criminales", "Dirección Central de Investigaciones Criminales"],
  MOPC: ["Ministerio de Obras Públicas y Comunicaciones", "Obras Públicas"],
  MICM: ["Ministerio de Industria, Comercio y Mipymes", "Ministerio de Industria y Comercio"],
  MINERD: ["Ministerio de Educación"],
  MSP: ["Ministerio de Salud Pública", "Salud Pública"],
  SNS: ["Servicio Nacional de Salud"],
  SRSEN: ["Servicio Regional de Salud Enriquillo"],
  Digesett: ["Dirección General de Seguridad de Tránsito y Transporte Terrestre"],
  Edesur: ["Empresa Distribuidora de Electricidad del Sur"],
  INAPA: ["Instituto Nacional de Aguas Potables y Alcantarillados"],
  INFOTEP: ["Instituto de Formación Técnico Profesional"],
  UASD: ["Universidad Autónoma de Santo Domingo"],
  UCATEBA: ["Universidad Católica Tecnológica de Barahona"],
  COE: ["Centro de Operaciones de Emergencias"],
  ADP: ["Asociación Dominicana de Profesores"],
  INABIE: ["Instituto Nacional de Bienestar Estudiantil"],
  UTEPDA: ["Unidad Técnica Ejecutora de Proyectos de Desarrollo Agroforestal"],
  CSMP: ["Consejo Superior del Ministerio Público"],
  RD: ["República Dominicana"],
};

export const DEFAULT_LEXICONS: Lexicons = { aliases: DEFAULT_ALIASES };

// ---------------------------------------------------------------- normalization

/** Strips accents, unifies apostrophes and dashes, lowercases, collapses spaces. */
export function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[’‘`´]/g, "'")
    .replace(/[‐‑‒–—―−]/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Normalized word tokens (letters/digits with inner apostrophes). */
export function words(s: string): string[] {
  return (norm(s).match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) ?? []) as string[];
}

const CONNECTORS = new Set(["de", "del", "la", "las", "los"]);

// Words that may open a sentence with a capital letter without being a name. One such
// word is dropped from the front of a span before it is looked up.
const COMMON_LEADING = new Set(
  (
    "el la los las lo un una unos unas al del de en con por para segun tras durante desde hasta sobre entre ante bajo sin " +
    "este esta estos estas ese esa esos esas aquel aquella dicho dicha tambien ademas mientras cuando donde como que quien quienes cual " +
    "ayer hoy manana anoche anteayer otro otra otros otras varios varias cada todo toda todos todas su sus ya aun solo luego despues antes " +
    "entonces asi aunque pero sino porque pues si ni no y o e u mas menos ambos ambas dos tres cuatro cinco seis siete ocho nueve diez " +
    "lunes martes miercoles jueves viernes sabado domingo enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre " +
    "dr dra ing lic licda licdo sr sra srta don dona profesor profesora padre madre monsenor " +
    // frequent headline openers: verbs and collective nouns
    "arrestan apresan detienen detiene arresta apresa inauguran inaugura entregan entrega anuncian anuncia denuncian denuncia reportan reporta " +
    "realizan realiza celebran celebra inician inicia continua continuan piden pide reclaman reclama exigen exige muere mueren fallece fallecen " +
    "resultan rescatan rescata llegan llega abren abre cierran cierra suspenden suspende aprueban aprueba construyen construye reciben recibe " +
    "capacitan capacita ocupan ocupa decomisan decomisa investigan investiga buscan busca alertan alerta advierten advierte destacan destaca " +
    "llaman llama invitan invita preparan prepara promueven promueve impulsan impulsa reconocen reconoce premian premia eligen elige escoge escogen " +
    "designan designa juramentan juramenta inaugurado inaugurada nuevo nueva nuevos nuevas gran grandes primer primera primeros " +
    "autoridades agentes residentes vecinos comunitarios moradores familiares decenas cientos miles estudiantes maestros medicos productores " +
    "pescadores agricultores conductores motoristas jovenes hombre hombres mujer mujeres personas pacientes docentes trabajadores obreros " +
    "barahoneros barahoneras barahonero barahonera dominicanos dominicana dominicano"
  ).split(/\s+/),
);

// First words that mark an institution, place or thing rather than a person.
const NON_PERSON_HEADS = new Set(
  (
    "ministerio ministro ministra policia fiscalia procuraduria procurador procuradora hospital centro escuela liceo colegio universidad recinto instituto " +
    "ayuntamiento alcaldia alcalde alcaldesa gobierno gobernacion gobernador gobernadora senado senador senadora camara diputado diputada tribunal corte juzgado " +
    "consejo direccion director directora departamento servicio unidad oficina junta comision comite asociacion federacion club liga iglesia parroquia " +
    "fundacion banco empresa compania cooperativa playa rio laguna lago loma sierra carretera autopista avenida calle barrio sector paraje provincia municipio " +
    "distrito region parque plaza mercado puerto aeropuerto estadio ingenio malecon hotel feria festival premio programa plan proyecto operativo operacion " +
    "cuerpo defensa ejercito armada fuerza bomberos cruz pabellon ceremonial navidad semana carnaval republica estado nacional regional partido movimiento " +
    "zona edificio hogar albergue clinica dispensario farmacia museo biblioteca teatro catedral capilla batey"
  ).split(/\s+/),
);

// Common Spanish and Dominican given names. A capitalized word that opens a sentence is
// treated as grammar (a verb or common noun), unless it is one of these or a place:
// then it must be found in the sources like any other name.
const GIVEN_NAMES = new Set(
  (
    "jose juan maria ana luis carlos pedro ramon rafael manuel francisco miguel antonio jesus angel julio jorge roberto fernando ricardo " +
    "hector victor eduardo alberto andres felix juana rosa carmen josefa mercedes altagracia margarita teresa isabel luz elena marta martha " +
    "ramona francisca yolanda miguelina santo santa domingo alejandro alexander anthony bienvenido cesar cristian christian daniel " +
    "david diego edwin elias emilio enrique ernesto esteban eugenio fausto federico freddy gabriel gerardo gilberto guillermo gustavo " +
    "hipolito ignacio ismael ivan jaime javier jeremias joel jonathan josue julian kelvin leonardo leonel lorenzo marcos mario martin " +
    "mateo mauricio max nelson nicolas noel octavio omar orlando oscar pablo patricio rafael raul reinaldo rene ruben samuel santiago " +
    "sergio simon teodoro tomas vicente wilson william yonathan adriana alba alicia amelia andrea angela antonia beatriz belkis carolina " +
    "catalina cecilia clara claudia cristina daisy dalia daniela diana dolores dominga elizabeth esperanza estela eva fatima flor gisela " +
    "gloria graciela guadalupe ines irene iris jacqueline josefina julia juliana karina laura leticia lidia lourdes lucia luisa magdalena " +
    "maribel marisol mayra milagros miriam monica nancy natalia nilda noemi norma olga paola patricia paula raquel rocio rosario ruth " +
    "sandra sara silvia sofia sonia susana tatiana veronica virginia viviana wendy ximena yesenia yokasta zoila virgilina ericsonni " +
    "edgar emma nidio alfonzo alfonso carlos cristobal edgar emeterio"
  ).split(/\s+/),
);

const PLACE_WORDS = new Set(PLACES.flatMap((p) => words(p)));
for (const extra of ["santo", "domingo", "republica", "dominicana", "rd", "sur", "suroeste", "enriquillo", "bahoruco", "independencia", "pedernales", "azua", "san", "juan", "nueva", "york", "boston"]) {
  PLACE_WORDS.add(extra);
}

// ---------------------------------------------------------------- name spans

type Span = { original: string; words: string[]; start: number };

/**
 * Runs of capitalized words, joined by connector chains that start with "de"/"del"
 * ("de la Rosa", "del Carmen", "de los Santos"), never across punctuation. A bare
 * "la" does not join: "en Barahona la Feria" is two names.
 */
export function nameSpans(text: string): Span[] {
  const tokenRe = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
  const toks: { t: string; start: number; end: number }[] = [];
  for (const m of text.matchAll(tokenRe)) toks.push({ t: m[0], start: m.index!, end: m.index! + m[0].length });

  const spans: Span[] = [];
  let cur: typeof toks = [];
  const flush = () => {
    // Trailing connectors are not part of the name.
    while (cur.length && CONNECTORS.has(cur[cur.length - 1]!.t.toLowerCase())) cur.pop();
    if (cur.length) {
      const first = cur[0]!;
      const last = cur[cur.length - 1]!;
      const original = text.slice(first.start, last.end);
      spans.push({ original, words: words(original), start: first.start });
    }
    cur = [];
  };
  const isCap = (t: string) => /^\p{Lu}/u.test(t) && !/^\p{N}/u.test(t);

  for (let i = 0; i < toks.length; i++) {
    const tok = toks[i]!;
    const prev = toks[i - 1];
    const gap = prev ? text.slice(prev.end, tok.start) : "";
    const cleanGap = /^\s+$/.test(gap);
    if (cur.length && !cleanGap) flush();
    if (isCap(tok.t)) {
      cur.push(tok);
    } else if (cur.length && (tok.t === "de" || tok.t === "del") && cleanGap) {
      // Allow chains like "de la", "de los": look past connectors to the next word.
      let j = i;
      while (j < toks.length && CONNECTORS.has(toks[j]!.t) && /^\s+$/.test(text.slice(toks[j - 1]!.end, toks[j]!.start))) j++;
      const next = toks[j];
      const nextGap = next ? text.slice(toks[j - 1]!.end, next.start) : "";
      if (next && /^\s+$/.test(nextGap) && isCap(next.t)) {
        for (let k = i; k < j; k++) cur.push(toks[k]!);
        i = j - 1;
      } else flush();
    } else {
      flush();
    }
  }
  flush();
  return spans;
}

/** Normalized word tokens where every multi-word name span collapses into one token. */
export function proseTokens(text: string): string[] {
  const spans = nameSpans(text).filter((s) => s.words.length > 1);
  const out: string[] = [];
  let pos = 0;
  for (const span of spans) {
    out.push(...words(text.slice(pos, span.start)));
    out.push(span.words.join("_"));
    pos = span.start + span.original.length;
  }
  out.push(...words(text.slice(pos)));
  return out;
}

function phraseIn(corpus: string, ws: string[]): boolean {
  if (ws.length === 0) return true;
  return corpus.includes(` ${ws.join(" ")} `);
}

function isSubsequence(needle: string[], hay: string[]): boolean {
  let j = 0;
  for (const w of hay) if (w === needle[j]) j++;
  return j === needle.length;
}

function stripLeadingCommon(ws: string[]): string[] {
  return ws.length && COMMON_LEADING.has(ws[0]!) ? ws.slice(1) : ws;
}

function aliasPasses(spanWords: string[], corpus: string, aliases: Record<string, string[]>): boolean {
  const key = spanWords.join(" ");
  for (const [alias, expansions] of Object.entries(aliases)) {
    const aliasWords = words(alias);
    if (key === aliasWords.join(" ") && expansions.some((e) => phraseIn(corpus, words(e)))) return true;
    if (expansions.some((e) => words(e).join(" ") === key) && phraseIn(corpus, aliasWords)) return true;
  }
  return false;
}

/** Could this span be a person's name? (Used only for the sensitive rules.) */
function personLike(span: Span, outletWords: Set<string>, aliases: Record<string, string[]>): boolean {
  const core = stripLeadingCommon(span.words).filter((w) => !CONNECTORS.has(w));
  if (core.length === 0) return false;
  if (/^[\p{Lu}\p{N}]{2,8}$/u.test(span.original.replace(/\s+/g, ""))) return false; // acronym
  if (NON_PERSON_HEADS.has(core[0]!)) return false;
  if (core.every((w) => PLACE_WORDS.has(w) || outletWords.has(w))) return false;
  const key = core.join(" ");
  if (Object.keys(aliases).some((a) => norm(a) === key)) return false;
  if (core.length === 1 && COMMON_LEADING.has(core[0]!)) return false;
  return true;
}

// ---------------------------------------------------------------- numbers

const UNITS: Record<string, number> = {
  cero: 0, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiuno: 21, veintiun: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
};
const TENS: Record<string, number> = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const HUNDREDS: Record<string, number> = {
  cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400,
  quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700,
  ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
};

/** Replaces Spanish number words (already normalized) with digits: "dos mil quinientos" → "2500". */
export function digitizeNumberWords(normText: string): string {
  const toks = normText.split(" ");
  const out: string[] = [];
  let i = 0;
  while (i < toks.length) {
    const w = toks[i]!;
    const startsNumber = w in UNITS || w in TENS || w in HUNDREDS || w === "mil" || ((w === "un" || w === "una") && toks[i + 1] === "mil");
    if (!startsNumber) {
      out.push(w);
      i++;
      continue;
    }
    let total = 0;
    let current = 0;
    let consumed = 0;
    while (i < toks.length) {
      const t = toks[i]!;
      if ((t === "un" || t === "una") && toks[i + 1] === "mil" && consumed === 0) {
        current += 1;
      } else if (t in UNITS) current += UNITS[t]!;
      else if (t in TENS) current += TENS[t]!;
      else if (t in HUNDREDS) current += HUNDREDS[t]!;
      else if (t === "mil") {
        total += (current || 1) * 1000;
        current = 0;
      } else if (t === "y" && consumed > 0 && toks[i - 1]! in TENS && toks[i + 1] !== undefined && toks[i + 1]! in UNITS) {
        // "treinta y cinco" — only after a tens word, so "entre tres y once" stays two numbers
      } else break;
      consumed++;
      i++;
    }
    out.push(String(total + current));
  }
  return out.join(" ");
}

const MONTHS: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8,
  septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
};

type NumMention =
  | { kind: "money"; raw: string; values: number[]; currency: "RD" | "US" | "$" }
  | { kind: "percent"; raw: string; values: number[] }
  | { kind: "date"; raw: string; day: number; month: number }
  | { kind: "time"; raw: string; minutes: number[] }
  | { kind: "plain"; raw: string; values: number[] };

/** All readings of a digit string: "1,500" → [1500, 1.5]; "1.500,50" → [1500.5]. */
export function readDigits(s: string): number[] {
  const seps = s.match(/[.,]/g) ?? [];
  const digitsOnly = Number(s.replace(/[.,]/g, ""));
  if (seps.length === 0) return [digitsOnly];
  const lastSep = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
  const tail = s.length - lastSep - 1;
  const asDecimal = Number(s.slice(0, lastSep).replace(/[.,]/g, "") + "." + s.slice(lastSep + 1));
  const sameSep = new Set(seps).size === 1;
  const out = new Set<number>();
  if (seps.length === 1) {
    if (tail === 3) out.add(digitsOnly);
    out.add(asDecimal);
  } else if (sameSep) {
    out.add(digitsOnly); // 1,500,000
  } else {
    out.add(asDecimal); // 1.500,50 or 1,500.50
  }
  return [...out].filter(Number.isFinite);
}

const SCALE: Record<string, number> = { mil: 1e3, millon: 1e6, millones: 1e6, "mil millones": 1e9, millardos: 1e9 };

/** Extracts numeric mentions from (normalized, digitized) text. */
export function numberMentions(text: string): NumMention[] {
  const t = digitizeNumberWords(norm(text)).replace(/(\d)\s*(?:ro|ero|º|°|o)\b(?=\s+de\s+[a-z]+)/g, "$1").replace(/\bprimero de\b/g, "1 de");
  const out: NumMention[] = [];
  const re =
    /(?<cur>rd\s?\$|us\s?\$|u\$s|\$)?\s?(?<num>\d[\d.,]*\d|\d)(?<time>:\d{2})?(?<scale>\s+(?:mil millones|millones|millon|millardos|mil)(?![a-z]))?(?<rest>\s*(?:%|por ciento)|\s+de\s+(?:pesos|dolares)|\s+(?:pesos|dolares)|\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?![a-z])|\s*(?:a\s?\.?\s?m\b\.?|p\s?\.?\s?m\b\.?|de la manana|de la tarde|de la noche|horas))?/g;
  for (const m of t.matchAll(re)) {
    const g = m.groups!;
    const raw = m[0].trim();
    const num = g.num!;
    const rest = (g.rest ?? "").trim();
    const cur = g.cur?.replace(/\s/g, "");
    const scale = g.scale ? SCALE[g.scale.trim()] ?? 1 : 1;

    const monthWord = /^de\s+([a-z]+)$/.exec(rest)?.[1];
    if (monthWord && MONTHS[monthWord] && !g.time && !cur && !g.scale) {
      out.push({ kind: "date", raw, day: Number(num), month: MONTHS[monthWord]! });
      continue;
    }
    if (g.time || /^(a|p)\s?\.?\s?m|^de la|^horas/.test(rest)) {
      const h = Number(num.replace(/[.,].*$/, ""));
      const min = g.time ? Number(g.time.slice(1)) : 0;
      if (h <= 24 && min < 60) {
        const pm = /^p|tarde|noche/.test(rest);
        const am = /^a|manana/.test(rest);
        const base = (h % 12) * 60 + min;
        const minutes = pm ? [base + 720] : am ? [base] : rest === "horas" ? [h * 60 + min] : [base, base + 720, h * 60 + min];
        out.push({ kind: "time", raw, minutes: [...new Set(minutes)] });
        continue;
      }
    }
    const values = readDigits(num).map((v) => v * scale);
    if (/%|por ciento/.test(rest)) {
      out.push({ kind: "percent", raw, values });
      continue;
    }
    const currency: "RD" | "US" | "$" | undefined = cur
      ? cur.startsWith("rd")
        ? "RD"
        : cur.startsWith("us") || cur === "u$s"
          ? "US"
          : "$"
      : /pesos/.test(rest)
        ? "RD"
        : /dolares/.test(rest)
          ? "US"
          : undefined;
    if (currency) out.push({ kind: "money", raw, values, currency });
    else out.push({ kind: "plain", raw, values });
  }
  return out;
}

function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-9);
}

function numberSupported(m: NumMention, src: NumMention[]): boolean {
  switch (m.kind) {
    case "date":
      return src.some((s) => s.kind === "date" && s.day === m.day && s.month === m.month);
    case "time":
      return src.some((s) => s.kind === "time" && s.minutes.some((x) => m.minutes.includes(x)));
    case "money":
      return src.some(
        (s) =>
          s.kind === "money" &&
          (s.currency === m.currency || s.currency === "$" || m.currency === "$") &&
          s.values.some((v) => m.values.some((w) => close(v, w))),
      );
    case "percent":
      return src.some((s) => (s.kind === "percent" || s.kind === "plain") && s.values.some((v) => m.values.some((w) => close(v, w))));
    case "plain":
      return src.some((s) => {
        if (s.kind === "date") return m.values.some((w) => w === s.day);
        if (s.kind === "time") {
          const hours = s.minutes.flatMap((x) => [Math.floor(x / 60), Math.floor(x / 60) % 12]);
          return m.values.some((w) => hours.includes(w));
        }
        return s.values.some((v) => m.values.some((w) => close(v, w)));
      });
  }
}

// ---------------------------------------------------------------- the check

const GUILT_ROOTS = [
  "condenad", "culpable", "asesin", "homicid", "violador", "sicari", "narcotrafic", "feminicid",
  "secuestrador", "ladron", "delincuent", "criminal", "estafador", "pandiller", "abusador",
];

const QUOTE_RE = /[“«"]([^”»"]{2,300})[”»"]/g;

/** Blanks out quoted passages and RD$/US$ prefixes, keeping offsets and breaking spans. */
function withoutQuotesAndCurrency(text: string): string {
  return text
    .replace(QUOTE_RE, (m) => "|" + " ".repeat(Math.max(0, m.length - 2)) + "|")
    .replace(/\b(?:RD|US|U)\$/g, (m) => " ".repeat(m.length - 1) + "$");
}

/**
 * A single capitalized word that opens a sentence and is followed by a lowercase word
 * is grammar ("Despliegan patrullas…", "Fue apresado…"), unless it is a common given
 * name or a place, which must still be found in the sources.
 */
function isGrammarCapital(text: string, span: Span): boolean {
  if (span.words.length !== 1) return false;
  const w = span.words[0]!;
  if (GIVEN_NAMES.has(w) || PLACE_WORDS.has(w)) return false;
  if (/^[\p{Lu}\p{N}]{2,}$/u.test(span.original)) return false; // acronyms are checked
  const before = text.slice(0, span.start).trimEnd();
  const opensSentence = before === "" || /[.!?:;¿¡“«"(\n|—–-]$/.test(before);
  const after = text.slice(span.start + span.original.length);
  const nextIsLower = /^\s+[\p{Ll}\p{N}]/u.test(after) || /^\s*$/.test(after);
  return opensSentence && nextIsLower;
}

export function checkFacts(
  out: { headline: string; summary: string },
  sources: SourceDoc[],
  lex: Lexicons = DEFAULT_LEXICONS,
  opts: CheckOptions = {},
): Violation[] {
  const violations: Violation[] = [];
  const add = (kind: ViolationKind, text: string) => {
    if (!violations.some((v) => v.kind === kind && v.text === text)) violations.push({ kind, text });
  };

  const sourceRaw = sources.map((s) => `${s.outlet}\n${s.title}\n${s.text}`);
  const corpusWords = sourceRaw.flatMap((s) => words(digitizeNumberWords(norm(s))));
  const corpus = ` ${sourceRaw.map((s) => words(s).join(" ")).join(" | ")} `;
  const corpusDigitized = ` ${corpusWords.join(" ")} `;
  const sourceSpans = sourceRaw.flatMap((s) => nameSpans(s).map((sp) => sp.words.filter((w) => !CONNECTORS.has(w))));
  const outletWords = new Set(sources.flatMap((s) => words(s.outlet)));
  const ours = `${out.headline}\n${out.summary}`;

  // names (quoted text is checked by the quote rule; currency prefixes are not names)
  for (const raw of [out.headline, out.summary]) {
    const part = withoutQuotesAndCurrency(raw);
    for (const span of nameSpans(part)) {
      const ws = span.words;
      const core = stripLeadingCommon(ws);
      const coreNoConn = core.filter((w) => !CONNECTORS.has(w));
      const ok =
        phraseIn(corpus, ws) ||
        phraseIn(corpus, core) ||
        core.length === 0 ||
        isGrammarCapital(part, span) ||
        (coreNoConn.length > 0 && sourceSpans.some((sp) => isSubsequence(coreNoConn, sp))) ||
        aliasPasses(ws, corpus, lex.aliases) ||
        aliasPasses(core, corpus, lex.aliases);
      if (!ok) add("name", span.original);
    }
  }

  // numbers
  const srcNums = sourceRaw.flatMap((s) => numberMentions(s));
  for (const m of numberMentions(ours)) {
    if (!numberSupported(m, srcNums)) add("number", m.raw);
  }

  // quotes
  for (const m of ours.matchAll(QUOTE_RE)) {
    const q = words(digitizeNumberWords(norm(m[1]!)));
    if (q.length && !corpusDigitized.includes(` ${q.join(" ")} `)) add("quote", m[1]!);
  }

  // guilt words
  const ourWords = words(ours);
  for (const root of GUILT_ROOTS) {
    const used = ourWords.find((w) => w.startsWith(root));
    if (used && !corpusWords.some((w) => w.startsWith(root))) add("guilt", used);
  }

  // copying: 12+ consecutive words of prose from a source, outside quotes. Each name
  // ("Octavo Ceremonial del Pabellón de la Fama") counts as one word: reusing names and
  // titles is reporting, not copying.
  const unquoted = proseTokens(ours.replace(QUOTE_RE, " | "));
  const grams = new Map<string, string>();
  const N = 12;
  for (const s of sourceRaw) {
    const ws = proseTokens(s);
    for (let i = 0; i + N <= ws.length; i++) grams.set(ws.slice(i, i + N).join(" "), "");
  }
  for (let i = 0; i + N <= unquoted.length; i++) {
    const g = unquoted.slice(i, i + N).join(" ");
    if (grams.has(g)) {
      add("copy", g.replace(/_/g, " "));
      break;
    }
  }

  // sensitive: no person-like names at all; Sucesos: none in the headline
  const sensitiveParts = opts.sensitive ? [out.headline, out.summary] : opts.category === "Sucesos" ? [out.headline] : [];
  for (const part of sensitiveParts) {
    for (const span of nameSpans(part)) {
      if (personLike(span, outletWords, lex.aliases)) add("sensitive", span.original);
    }
  }

  return violations;
}
