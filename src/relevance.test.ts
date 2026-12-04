import { describe, expect, it } from "vitest";
import { firstPlace, isSensitive, mentionsBarahona } from "./relevance.js";

describe("mentionsBarahona", () => {
  it.each([
    ["Operativo en el malecón de Barahona", true],
    ["Productores de Vicente Noble reciben semillas", true],
    ["Inauguran plaza en Polo, provincia Barahona", true],
    ["Obras en Cabral avanzan", true],
    ["Roban a médicos del hospital Cabral y Báez en Santiago", false],
    ["La Fundación Popular entrega becas", false],
    ["El polo turístico del este crece", false],
    ["Crece el nivel del Lago Enriquillo", false],
    ["El alcalde de Moca inaugura una calle", false],
  ])("%s → %s", (text, expected) => {
    expect(mentionsBarahona(text)).toBe(expected);
  });
});

describe("isSensitive", () => {
  it.each([
    ["Investigan agresión a menor de edad", true],
    ["Muere una niña en accidente en Cabral", true],
    ["Joven de 15 años resulta herido", true],
    ["Denuncian abuso sexual", true],
    ["Hombre de 34 años es apresado", false],
    ["Inauguran feria del larimar", false],
    ["Gobierno entrega kits escolares a niños afectados por incendio", false],
    ["Escuela celebra fiesta navideña con niños de Polo", false],
  ])("%s → %s", (text, expected) => {
    expect(isSensitive(text)).toBe(expected);
  });
});

describe("firstPlace", () => {
  it("returns the first named town, or Barahona", () => {
    expect(firstPlace("Un hecho en Canoa, Vicente Noble")).toBe("Canoa");
    expect(firstPlace("Un hecho en la ciudad")).toBe("Barahona");
  });
});
