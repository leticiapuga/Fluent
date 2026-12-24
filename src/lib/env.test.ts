import { expect, it, vi } from "vitest";
import { getSupabaseEnv } from "./env";
import { ConfigurationError, logError } from "./errors";
it("indica as variáveis ausentes", () => {
  expect(() => getSupabaseEnv({})).toThrow(
    /NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
  );
});
it("rejeita valores inválidos sem revelar o conteúdo", () => {
  const read = () =>
    getSupabaseEnv({
      NEXT_PUBLIC_SUPABASE_URL: "ftp://example.org",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "privado",
    });
  expect(read).toThrow(ConfigurationError);
  expect(read).not.toThrow(/privado/);
});
it("omite detalhes internos do log", () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    logError("render", new Error("privado"));
    expect(JSON.parse(spy.mock.calls[0][0])).toMatchObject({
      operation: "render",
      code: "UNEXPECTED_ERROR",
    });
    expect(spy.mock.calls[0][0]).not.toContain("privado");
  } finally {
    spy.mockRestore();
  }
});
