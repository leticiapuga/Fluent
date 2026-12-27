import { it, expect, vi, afterEach } from "vitest";
import { requestDecision, probeAll, payload } from "./n8n";
const config = { N8N_URL: "http://127.0.0.1:5678", N8N_TOKEN: crypto.randomUUID() };
const id = crypto.randomUUID();
const input = payload.parse({
  id,
  key: "fluent:" + id,
  kind: "atraso",
  version: 1,
  ticket_id: crypto.randomUUID(),
  order_id: null,
  category: "acesso",
  overdue: true,
  rated: false,
  assigned: false,
  status: "aberto",
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("sonda os três webhooks e autentica o contrato mínimo", async () => {
  vi.stubEnv("N8N_URL", config.N8N_URL);
  vi.stubEnv("N8N_TOKEN", config.N8N_TOKEN);
  const fetcher = vi.fn(async (_url: string, init: RequestInit) => {
    const { probe, ...data } = JSON.parse(String(init.body));
    const headers = new Headers(init.headers);
    expect(headers.get("x-fluent-token")).toBe(config.N8N_TOKEN);
    expect(headers.get("idempotency-key")).toBe(data.key);
    return Response.json({ ...data, decision: probe ? "pong" : "invalid" });
  });
  vi.stubGlobal("fetch", fetcher);
  expect(await probeAll()).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(3);
});
it("distingue indisponibilidade antes do envio de conexão perdida", async () => {
  for (const code of ["ECONNREFUSED", "ECONNRESET"]) {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("connection", { cause: { code } })),
    );
    expect((await requestDecision(input, config)).result).toBe(
      code === "ECONNREFUSED" ? "offline" : "invalid",
    );
  }
});
it("interrompe requisição sem confirmação no prazo", async () => {
  vi.stubGlobal(
    "fetch",
    (_url: string, { signal }: RequestInit) =>
      new Promise((_, reject) =>
        signal?.addEventListener("abort", () => reject(Error())),
      ),
  );
  expect((await requestDecision(input, config, 10)).result).toBe("timeout");
});
it("valida origem, chave, resposta e decisão", async () => {
  const result = { id, key: input.key, version: 1, kind: "atraso", decision: "alertar" };
  for (const patch of [
    { id: crypto.randomUUID() },
    { key: "outra" },
    { decision: "solicitar" },
    { extra: true },
    {},
  ]) {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ ...result, ...patch })),
    );
    expect((await requestDecision(input, config)).result).toBe(
      Object.keys(patch).length ? "invalid" : "ok",
    );
  }
  expect(payload.safeParse({ ...input, subject: "privado" }).success).toBe(false);
  await expect(
    requestDecision(input, { ...config, N8N_URL: "http://externo.invalid" }),
  ).rejects.toThrow();
});
