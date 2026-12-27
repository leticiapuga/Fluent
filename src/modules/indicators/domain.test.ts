import { it, expect } from "vitest";
import { filters, allowedSections, metrics, percent, duration } from "./domain";
it("calcula valores com arredondamento apenas na apresentação", () => {
  const values = metrics({
    section: "comercial",
    orders: 2,
    cents: 13001,
    units: 13,
    total: 0,
    rows: [],
  });
  expect(values[0][1]).toBe("R$ 130,01");
  expect(values[1][1]).toBe("R$ 65,01");
  expect(percent(1.5, 2)).toBe("75%");
  expect(percent(2, 3)).toBe("66,7%");
  expect(duration(10800, 2)).toBe("01:30:00");
  expect(duration(90000, 1)).toBe("25:00:00");
});
it("separa zero real de denominador ausente", () => {
  expect(percent(0, 1)).toBe("0%");
  expect(percent(0, 0)).toBe("—");
  expect(duration(0, 0)).toBe("—");
  expect(
    metrics({
      section: "automacoes",
      runs: 2,
      success: 1,
      eligible: 0,
      fallbacks: 0,
      rows: [],
    })[1][1],
  ).toBe("—");
  expect(
    metrics({
      section: "comercial",
      orders: 0,
      cents: 0,
      total: 0,
      units: 0,
      rows: [],
    })[1][1],
  ).toBe("—");
});
it("usa o dia local na virada de mês em UTC", () => {
  expect(
    filters({}, allowedSections("professor"), new Date("2026-03-01T02:59:59Z")).data,
  ).toEqual({ area: "educacao", inicio: "2026-01-30", fim: "2026-02-28", pagina: 1 });
});
it.each([
  { area: "comercial" },
  { inicio: "2025-02-29" },
  { inicio: "2025-01-02", fim: "2025-01-01" },
  { fim: ["2025-01-01"] },
  { pagina: "0" },
  { pagina: "1.2" },
])("rejeita painel ou filtro indevido %#", (q) => {
  expect(filters(q, allowedSections("professor")).success).toBe(false);
});
