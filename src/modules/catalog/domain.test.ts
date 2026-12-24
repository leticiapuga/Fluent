import { it, expect } from "vitest";
import { parseFilters, catalogUrl } from "./domain";
it("normaliza limites e ignora parâmetros desconhecidos", () => {
  expect(
    catalogUrl(
      parseFilters({
        pagina: "-2",
        idioma: "frances",
        ordem: "inválida",
        q: "a".repeat(101),
      }),
    ),
  ).toBe("/catalogo");
});
it("preserva seleções múltiplas e codifica texto na paginação", () => {
  const filters = parseFilters({
    q: " Chá & café ",
    nivel: ["B1", "A2", "A2"],
    tipo: "curso",
    ordem: "maior",
  });
  expect(catalogUrl(filters, 2)).toBe(
    "/catalogo?q=Ch%C3%A1+%26+caf%C3%A9&tipo=curso&nivel=A2&nivel=B1&ordem=maior&pagina=2",
  );
});
