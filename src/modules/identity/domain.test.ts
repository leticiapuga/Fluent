import { expect, it } from "vitest";
import { allowed, registration, roles, passwords, login, type Profile } from "./domain";
const valid = {
  nome: "Ana Silva",
  email: "ana@example.test",
  senha: "Abcdef1!",
  confirmacao: "Abcdef1!",
};
it.each([
  "Abcde1!",
  "abcdef1!",
  "ABCDEF1!",
  "Abcdefg!",
  "Abcdef12",
  "Abcdef1 ",
  "Aa1!" + "á".repeat(35),
])("recusa senha fora da política %#", (senha) => {
  const input = { senha, confirmacao: senha };
  expect(passwords.safeParse(input).success).toBe(false);
  expect(registration.safeParse({ ...valid, ...input }).success).toBe(false);
});
it("mantém o login de contas anteriores", () =>
  expect(login.safeParse({ email: valid.email, senha: "abcdefgh" }).success).toBe(true));
it("aceita os limites válidos", () =>
  expect(registration.safeParse(valid).success).toBe(true));
it.each([
  { nome: "Ana" },
  { nome: "" },
  { nome: "A " + "a".repeat(119) },
  { email: "sem-arroba" },
  { senha: "123", confirmacao: "123" },
  { confirmacao: "outra senha" },
  { senha: "á".repeat(37), confirmacao: "á".repeat(37) },
  { role: "administrador" },
])("rejeita dados de cadastro inválidos %#", (input) => {
  expect(registration.safeParse({ ...valid, ...input }).success).toBe(false);
});
it("nega sessão ausente e separa as áreas", () => {
  expect(allowed(null)).toBe(false);
  for (const role of roles) {
    const user: Profile = {
      id: crypto.randomUUID(),
      role,
      active: true,
      full_name: valid.nome,
    };
    expect(allowed({ ...user, active: false })).toBe(false);
    for (const target of roles) expect(allowed(user, target)).toBe(role === target);
  }
});
