import { describe, expect, it } from "vitest";
import { checkFacts, digitizeNumberWords, nameSpans, norm, numberMentions, readDigits, type SourceDoc } from "./guards.js";

// Synthetic sources written for the tests (no outlet text is stored in this public repo).
const SRC: SourceDoc[] = [
  {
    outlet: "Diario Libre",
    title: "Apresan a Juan Carlos Pérez Féliz en Barahona",
    text:
      "La Policía Nacional apresó a Juan Carlos Pérez Féliz, de 34 años, en el sector Villa Central de Barahona. " +
      "Según la institución, el hombre es investigado por el robo de RD$1,500,000. El operativo ocurrió a las 6:00 de la tarde " +
      "del 1ro de diciembre. Un testigo dijo: “Todo pasó muy rápido”. En el lugar también estaba Pedro Matos. " +
      "Participaron 3 patrullas y el 30 por ciento de los agentes de la zona. " +
      "Las autoridades informaron que el operativo se extendió durante varias horas para garantizar la seguridad de todos los residentes del sector. " +
      "Asistió el presidente de honor del Octavo Ceremonial del Pabellón de la Fama del Deporte de Barahona.",
  },
];

const kinds = (v: { kind: string }[]) => v.map((x) => x.kind);
const check = (headline: string, summary: string, sources = SRC, opts = {}) => checkFacts({ headline, summary }, sources, undefined, opts);

describe("normalization helpers", () => {
  it("strips accents and unifies apostrophes", () => {
    expect(norm("Ana D’Oleo Pérez")).toBe("ana d'oleo perez");
  });
  it("reads digit strings every plausible way", () => {
    expect(readDigits("1,500")).toEqual(expect.arrayContaining([1500, 1.5]));
    expect(readDigits("1.500")).toEqual(expect.arrayContaining([1500, 1.5]));
    expect(readDigits("1,500,000")).toEqual([1500000]);
    expect(readDigits("1.500,50")).toEqual([1500.5]);
    expect(readDigits("3.5")).toEqual([3.5]);
  });
  it("turns number words into digits without merging separate numbers", () => {
    expect(digitizeNumberWords("dos mil quinientos")).toBe("2500");
    expect(digitizeNumberWords("treinta y cinco personas")).toBe("35 personas");
    expect(digitizeNumberWords("entre tres y once anos")).toBe("entre 3 y 11 anos");
    expect(digitizeNumberWords("mas de mil productores")).toBe("mas de 1000 productores");
  });
  it("finds money, percent, date and time mentions", () => {
    const k = numberMentions("RD$31 millones, 30 %, el 6 de diciembre a las 6:00 de la tarde y 12 conductores").map((m) => m.kind);
    expect(k).toEqual(["money", "percent", "date", "time", "plain"]);
  });
  it("builds name spans joined by de/la and broken by punctuation", () => {
    expect(nameSpans("Ayer, Juan Carlos Pérez de la Rosa llegó a Barahona.").map((s) => s.original)).toEqual([
      "Ayer",
      "Juan Carlos Pérez de la Rosa",
      "Barahona",
    ]);
  });
});

describe("checkFacts — names", () => {
  it("passes a shortened real name (in-order words inside one source name)", () => {
    expect(check("Policía apresa a un hombre en Villa Central", "La Policía Nacional apresó a Juan Pérez en Villa Central, Barahona.")).toEqual([]);
  });
  it("fails an invented name", () => {
    expect(check("Policía apresa a un hombre", "La Policía Nacional apresó a Luis Gómez en Barahona.")).toEqual([{ kind: "name", text: "Luis Gómez" }]);
  });
  it("fails a name stitched from two different people", () => {
    expect(kinds(check("Apresan a un hombre", "La Policía apresó a Juan Matos en Barahona."))).toEqual(["name"]);
  });
  it("fails a wrong place, even a real Barahona town", () => {
    expect(check("Policía apresa a un hombre en Cabral", "El hecho ocurrió en Cabral.")).toEqual([{ kind: "name", text: "Cabral" }]);
  });
  it("matches inside an ALL CAPS source", () => {
    const caps: SourceDoc[] = [{ outlet: "Diario Digital Barahona", title: "APRESAN A JUAN CARLOS PÉREZ FÉLIZ EN BARAHONA", text: "" }];
    expect(check("Apresan a un hombre en Barahona", "Fue apresado Juan Pérez en Barahona.", caps)).toEqual([]);
  });
  it("treats D'Oleo and D’Oleo as the same name", () => {
    const src: SourceDoc[] = [{ outlet: "CDN", title: "Reconocen a Ana D’Oleo", text: "Ana D’Oleo fue reconocida en Barahona." }];
    expect(check("Reconocen a Ana D'Oleo", "Ana D'Oleo fue reconocida en Barahona.", src)).toEqual([]);
  });
  it("accepts 'Las Salinas' at the start of a sentence when the source names it", () => {
    const src: SourceDoc[] = [{ outlet: "CDN", title: "Obras en Las Salinas", text: "El Gobierno inició obras en Las Salinas." }];
    expect(check("Inician obras en Las Salinas", "Las Salinas recibe obras del Gobierno.", src)).toEqual([]);
    const other: SourceDoc[] = [{ outlet: "CDN", title: "Obras en Polo", text: "El Gobierno inició obras en Polo." }];
    expect(kinds(check("Inician obras", "Las Salinas recibe obras del Gobierno.", other))).toEqual(["name"]);
  });
  it("lets a common sentence opener through but not an invented subject", () => {
    expect(check("Arrestan a un hombre en Barahona", "Según la Policía Nacional, el hombre fue apresado.")).toEqual([]);
    expect(check("Despliegan agentes en Barahona", "Fue apresado un hombre en Villa Central.")).toEqual([]);
    expect(kinds(check("Hombre apresado en Barahona", "Ramón fue apresado en Barahona."))).toEqual(["name"]);
  });
  it("still checks a town that opens a sentence", () => {
    expect(check("Apresan a un hombre", "Cabral fue escenario del operativo.")).toEqual([{ kind: "name", text: "Cabral" }]);
  });
  it("resolves aliases in both directions", () => {
    expect(check("La PN apresa a un hombre", "La PN apresó a un hombre en Barahona.")).toEqual([]);
    const pn: SourceDoc[] = [{ outlet: "CDN", title: "La PN apresa a un hombre", text: "La PN informó del arresto en Barahona." }];
    expect(check("Policía Nacional apresa a un hombre", "La Policía Nacional informó del arresto en Barahona.", pn)).toEqual([]);
  });
});

describe("checkFacts — numbers", () => {
  it("passes matching ages, money by value, dates and times", () => {
    expect(
      check(
        "Investigan robo de RD$1.5 millones",
        "El hombre, de 34 años, es investigado por el robo de RD$1.5 millones. Ocurrió el 1 de diciembre a las 18:00.",
      ),
    ).toEqual([]);
  });
  it("fails a wrong age", () => {
    expect(check("Apresan a hombre", "El hombre, de 43 años, fue apresado.")).toEqual([{ kind: "number", text: "43" }]);
  });
  it("fails the right amount in the wrong currency", () => {
    expect(kinds(check("Investigan robo", "Investigan el robo de US$1.5 millones."))).toEqual(["number"]);
  });
  it("fails a wrong date and a wrong time", () => {
    expect(kinds(check("Apresan a hombre", "Ocurrió el 2 de diciembre."))).toEqual(["number"]);
    expect(kinds(check("Apresan a hombre", "Ocurrió a las 7:00 de la noche."))).toEqual(["number"]);
  });
  it("matches spelled-out numbers and 'por ciento' against digits and %", () => {
    expect(check("Despliegan patrullas", "Participaron tres patrullas y el 30 % de los agentes.")).toEqual([]);
  });
  it("does not merge 'tres y once' into 14", () => {
    const src: SourceDoc[] = [{ outlet: "N Digital", title: "Leche en escuela", text: "Estudiantes de entre 3 y 11 años reciben leche." }];
    expect(check("Leche en escuela", "Los estudiantes tienen entre tres y once años.", src)).toEqual([]);
  });
});

describe("checkFacts — quotes, guilt words, copying", () => {
  it("passes an exact quote and fails an invented one", () => {
    expect(check("Testigo describe el arresto", "Un testigo dijo: “Todo pasó muy rápido”.")).toEqual([]);
    expect(kinds(check("Testigo describe el arresto", "Un testigo dijo: “Fue muy rápido”."))).toEqual(["quote"]);
  });
  it("fails a guilt word the sources never used", () => {
    expect(check("Apresan a hombre", "El asesino fue apresado en Barahona.")).toEqual([{ kind: "guilt", text: "asesino" }]);
  });
  it("fails 12 or more consecutive copied words of prose", () => {
    const copied = "Las autoridades informaron que el operativo se extendió durante varias horas para garantizar la seguridad de los vecinos.";
    expect(kinds(check("Apresan a hombre en Villa Central", copied))).toContain("copy");
  });
  it("counts a long name as one word, so reusing names and titles is not copying", () => {
    const reused = "Asistió el presidente de honor del Octavo Ceremonial del Pabellón de la Fama del Deporte de Barahona.";
    expect(check("Barahona celebra su Pabellón de la Fama", reused)).toEqual([]);
    expect(check("Apresan a hombre en Villa Central", "La Policía Nacional apresó a Juan Carlos Pérez Féliz, de 34 años, en el sector Villa Central de Barahona.")).toEqual([]);
  });
  it("does not join two names across a bare 'la'", () => {
    expect(nameSpans("Inauguran en Barahona la Feria del Larimar").map((s) => s.original)).toEqual(["Inauguran", "Barahona", "Feria del Larimar"]);
  });
});

describe("checkFacts — sensitive rules", () => {
  it("allows no person names at all in a sensitive story", () => {
    expect(kinds(check("Investigan un caso en Barahona", "La Policía Nacional investiga a Juan Pérez.", SRC, { sensitive: true }))).toEqual(["sensitive"]);
    expect(check("Investigan un caso en Barahona", "La Policía Nacional investiga el caso en Villa Central.", SRC, { sensitive: true })).toEqual([]);
  });
  it("keeps person names out of Sucesos headlines only", () => {
    expect(kinds(check("Apresan a Juan Pérez en Barahona", "La Policía apresó a Juan Pérez.", SRC, { category: "Sucesos" }))).toEqual(["sensitive"]);
    expect(check("Apresan a un hombre en Barahona", "La Policía Nacional apresó a Juan Pérez.", SRC, { category: "Sucesos" })).toEqual([]);
  });
});

describe("checkFacts — robustness", () => {
  it("never throws on random input", () => {
    const alphabet = "aáeéiíoóuúñAÁEÉÑ 0123456789.,:;$%“”«»\"'’-RDUS\n";
    let seed = 42;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    const junk = (n: number) => Array.from({ length: n }, () => alphabet[Math.floor(rand() * alphabet.length)]).join("");
    for (let i = 0; i < 300; i++) {
      expect(() => checkFacts({ headline: junk(40), summary: junk(200) }, [{ outlet: junk(8), title: junk(40), text: junk(300) }])).not.toThrow();
    }
  });
});
