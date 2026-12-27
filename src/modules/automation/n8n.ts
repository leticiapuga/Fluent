import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { AutomationEvent } from "./domain";

export const eligible = z.enum(["distribuir", "atraso", "avaliar"]);
export const modes = z.enum(["nativo", "n8n", "automatico"]);
export const answers = z.enum([
  "distribuir:alta",
  "distribuir:media",
  "distribuir:baixa",
  "alertar",
  "solicitar",
  "ignorar",
]);
const base = z.strictObject({
  id: z.uuid(),
  kind: eligible,
  key: z.string(),
  version: z.literal(1),
});
export const payload = base
  .extend({
    ticket_id: z.uuid(),
    order_id: z.null(),
    category: z.enum(["pagamentos", "acesso", "tecnico", "conteudo", "outros"]),
    status: z.enum(["aberto", "andamento", "aguardando", "resolvido"]),
    assigned: z.boolean(),
    overdue: z.boolean(),
    rated: z.boolean(),
  })
  .refine((v) => v.key === "fluent:" + v.id);
type Input =
  (z.infer<typeof payload> & AutomationEvent) | (z.infer<typeof base> & { probe: true });
type Result =
  | { result: "ok"; answer: z.infer<typeof answers> | "pong" }
  | { result: "auth" | "offline" | "timeout" | "invalid" };
const settings = z.object({
  N8N_URL: z.url().refine((s) => {
    const u = new URL(s);
    return (
      u.origin === s &&
      (u.protocol === "https:" ||
        (u.protocol === "http:" &&
          ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname) &&
          !process.env.VERCEL))
    );
  }),
  N8N_TOKEN: z.string().regex(/^[a-zA-Z0-9_-]{32,128}$/),
});
export function config() {
  return settings.safeParse(process.env).data;
}
export function service() {
  const url = z.url().parse(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = z.string().startsWith("sb_secret_").parse(process.env.SUPABASE_SECRET_KEY);
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
export async function requestDecision(
  input: Input,
  credentials: z.infer<typeof settings>,
  timeout = 5000,
): Promise<Result> {
  const probe = "probe" in input;
  const data = probe
    ? base.extend({ probe: z.literal(true) }).parse(input)
    : payload.parse(input);
  const { N8N_URL, N8N_TOKEN } = settings.parse(credentials);
  const signal = AbortSignal.timeout(timeout);
  try {
    const response = await fetch(N8N_URL + "/webhook/fluent-" + data.kind, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-fluent-token": N8N_TOKEN,
        "idempotency-key": data.key,
      },
      redirect: "error",
      cache: "no-store",
      body: JSON.stringify(data),
      signal,
    });
    if ([401, 403].includes(response.status)) return { result: "auth" };
    if (!response.ok || !response.body) return { result: "invalid" };
    const reader = response.body.getReader();
    let raw = "";
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      raw += decoder.decode(value, { stream: true });
      if (raw.length > 2048) {
        await reader.cancel();
        return { result: "invalid" };
      }
    }
    const parsed = base
      .extend({ decision: answers.or(z.literal("pong")) })
      .safeParse(JSON.parse(raw + decoder.decode()));
    if (!parsed.success) return { result: "invalid" };
    const { decision, id, key, kind } = parsed.data;
    if (
      id !== data.id ||
      key !== data.key ||
      kind !== data.kind ||
      probe !== (decision === "pong")
    )
      return { result: "invalid" };
    if (
      !probe &&
      decision !== "ignorar" &&
      !(kind === "distribuir"
        ? decision.startsWith("distribuir:")
        : decision === (kind === "atraso" ? "alertar" : "solicitar"))
    )
      return { result: "invalid" };
    return { result: "ok", answer: decision };
  } catch (error) {
    if (signal.aborted) return { result: "timeout" };
    // Only failures before establishing a connection prove there was no delivery.
    if (
      error instanceof TypeError &&
      z
        .object({ code: z.enum(["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN"]) })
        .safeParse(error.cause).success
    )
      return { result: "offline" };
    return { result: "invalid" };
  }
}
export async function probeAll() {
  const settings = config();
  if (!settings) return false;
  const results = await Promise.all(
    eligible.options.map((kind) => {
      const id = crypto.randomUUID();
      return requestDecision(
        { kind, id, key: "fluent:" + id, version: 1, probe: true },
        settings,
      );
    }),
  );
  return results.every((r) => r.result === "ok");
}
export async function drain(db?: SupabaseClient, limit = 5) {
  const credentials = config();
  if (!credentials) return 0;
  const client = db ?? service();
  let processed = 0;
  for (let n = 0; n < limit; n++) {
    const { data } = await client.rpc("claim_workflow").throwOnError();
    if (!data) break;
    const { lease, event } = z.object({ lease: z.uuid(), event: payload }).parse(data);
    const response = await requestDecision(event, credentials);
    const { data: ok } = await client
      .rpc("finish_workflow", {
        target: event.id,
        lease,
        result: response.result,
        answer: response.result === "ok" ? response.answer : null,
      })
      .throwOnError();
    if (ok) processed++;
  }
  return processed;
}
