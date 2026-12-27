import { it, expect } from "vitest";
import { late, edit, opening, ticket } from "./domain";
it("mantém o SLA enquanto o aluno não responde e congela o resultado na resolução", () => {
  const due = "2026-12-27T15:00:00Z";
  const t = ticket.parse({
    id: crypto.randomUUID(),
    subject: "Teste",
    category: "acesso",
    agent_id: crypto.randomUUID(),
    opened_at: "2026-12-27T11:00:00Z",
    due_at: due,
    priority: "alta",
    status: "aguardando",
    rating: null,
    feedback: null,
    resolved_at: null,
  });
  expect(late(t, Date.parse(due))).toBe(false);
  expect(late(t, Date.parse(due) + 1)).toBe(true);
  expect(late({ ...t, resolved_at: due }, Date.parse(due) + 1000)).toBe(false);
  expect(late({ ...t, resolved_at: "2026-12-27T12:01:00-03:00" })).toBe(true);
});
it("recusa entradas inválidas", () => {
  expect(
    opening.safeParse({ topic: "abc", category_key: "acesso", description: " " }).success,
  ).toBe(false);
  for (const input of [
    { operation: "avaliar", score: 0, message: "" },
    { operation: "avaliar", score: 3.5, message: "" },
    { operation: "resolver", message: " " },
    { operation: "responder", message: "x".repeat(4001) },
  ])
    expect(edit.safeParse(input).success).toBe(false);
});
