import { it, vi, expect, afterEach } from "vitest";
import Stripe from "stripe";
import { commerceSandbox } from "../commerce-fixtures";
import { POST } from "@/app/api/stripe/webhook/route";
import { orderSchema, orderQuery } from "@/modules/commerce/domain";
import { checkoutParams } from "@/modules/payments/params";
vi.mock("server-only", () => ({}));
const local = it.skipIf(process.env.FLUENT_LOCAL_TESTS !== "1");
afterEach(() => vi.unstubAllEnvs());
async function setup() {
  const env = commerceSandbox();
  try {
    const { db, prefix } = env;
    const { client, id } = await env.student();
    const { data: p } = await db
      .from("products")
      .insert({
        title: "Curso temporário",
        language: "ingles",
        level: "A1",
        slug: prefix,
        kind: "curso",
        price_cents: 12345,
        access_days: 365,
        description: "Descrição",
        summary: "Resumo",
        cover: 0,
        published: true,
      })
      .select()
      .single()
      .throwOnError();
    const add = () => client.rpc("change_cart", { add_ids: [p.id, p.id] }).throwOnError();
    const quote = { [p.id]: [12345, 365] };
    const place = (key = crypto.randomUUID()) =>
      client.rpc("place_order", { request_key: key, quote });
    const prepare = async (target: string) =>
      (
        await db
          .rpc("prepare_checkout", { target, buyer: id, cancel_order: false })
          .throwOnError()
      ).data;
    const order = async (target: string) =>
      orderSchema.parse(
        (
          await client
            .from("orders")
            .select(orderQuery)
            .eq("id", target)
            .single()
            .throwOnError()
        ).data,
      );
    await add();
    return { ...env, client, id, p, add, quote, place, prepare, order };
  } catch (e) {
    await env.cleanup();
    throw e;
  }
}
function events(target: string, attempt: string) {
  const secret = "whsec_" + crypto.randomUUID().replaceAll("-", "");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", secret);
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_" + crypto.randomUUID().replaceAll("-", ""));
  vi.stubEnv("APP_URL", "http://localhost:3000");
  const metadata = { fluent_order: target, fluent_attempt: attempt };
  const sessionId = "cs_test_" + crypto.randomUUID();
  const intent = "pi_" + crypto.randomUUID().replaceAll("-", "");
  const now = Math.floor(Date.now() / 1000);
  async function send(
    type: string,
    patch: Record<string, unknown> = {},
    offset = 0,
    eventId = "evt_" + crypto.randomUUID(),
    valid = true,
  ) {
    const base = { metadata, currency: "brl", livemode: false };
    const obj =
      type === "payment_intent.payment_failed"
        ? { ...base, object: "payment_intent", id: intent, amount: 12345 }
        : {
            ...base,
            object: "checkout.session",
            mode: "payment",
            id: sessionId,
            payment_intent: intent,
            status: "complete",
            payment_status: "paid",
            client_reference_id: target,
            amount_total: 12345,
          };
    const payload = JSON.stringify({
      type,
      id: eventId,
      created: now + offset,
      livemode: false,
      data: { object: { ...obj, ...patch } },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret });
    return (
      await POST(
        new Request("http://localhost:3000/api/stripe/webhook", {
          method: "POST",
          headers: { "stripe-signature": valid ? signature : "invalid" },
          body: payload,
        }),
      )
    ).status;
  }
  return { send, sessionId, now };
}
const paid = "checkout.session.completed";
local(
  "compra concorrente, preço manipulado, indisponibilidade e isolamento",
  async () => {
    const s = await setup();
    try {
      const { client, p, db, prepare } = s;
      expect((await client.from("cart_items").select()).data).toHaveLength(1);
      expect(
        (
          await client.rpc("place_order", {
            request_key: crypto.randomUUID(),
            quote: { [p.id]: [1, 300] },
          })
        ).error?.code,
      ).toBe("23514");
      await db
        .from("products")
        .update({ published: false })
        .eq("id", p.id)
        .throwOnError();
      expect((await s.place()).error?.code).toBe("23514");
      await db.from("products").update({ published: true }).eq("id", p.id).throwOnError();
      const key = crypto.randomUUID();
      const [a, b] = await Promise.all([s.place(key), s.place(key)]);
      expect(a.error).toBeNull();
      expect(a.data).toBe(b.data);
      const other = await s.student();
      expect((await other.client.from("orders").select()).data).toEqual([]);
      expect((await other.client.from("order_items").select()).data).toEqual([]);
      expect(
        (await client.from("orders").update({ state: "aprovado" }).eq("id", a.data))
          .error,
      ).toBeTruthy();
      await s.add();
      expect((await s.place()).error?.code).toBe("23505");
      await db
        .from("products")
        .update({ price_cents: 900 })
        .eq("id", p.id)
        .throwOnError();
      const [one, two] = await Promise.all([prepare(a.data), prepare(a.data)]);
      expect(one.id).toBeTruthy();
      expect(one.id).toBe(two.id);
      const order = await s.order(a.data);
      expect(order.order_items[0]).toMatchObject({
        price_cents: 12345,
        access_days: 365,
      });
      expect(
        checkoutParams(order, one.id, "http://localhost:3000").line_items?.[0].price_data
          ?.unit_amount,
      ).toBe(12345);
      expect(
        (
          await client.rpc("prepare_checkout", {
            target: a.data,
            buyer: s.id,
            cancel_order: true,
          })
        ).error,
      ).toBeTruthy();
    } finally {
      await s.cleanup();
    }
  },
);
local(
  "webhook HTTP rejeita assinatura e valores inválidos, recusa, aprova e deduplica fora de ordem",
  async () => {
    const s = await setup();
    try {
      const target = (await s.place().throwOnError()).data;
      const attempt = await s.prepare(target);
      const { sessionId, send } = events(target, attempt.id);
      await s.db
        .from("payment_attempts")
        .update({ session_id: sessionId })
        .eq("id", attempt.id)
        .throwOnError();
      expect(await send(paid, {}, 0, "evt_invalid", false)).toBe(400);
      expect(await send(paid, { amount_total: 1 })).toBe(500);
      expect(await send(paid, { id: "cs_test_different" })).toBe(500);
      expect(await send(paid, { payment_status: "unpaid" })).toBe(200);
      expect((await s.order(target)).state).toBe("pendente");
      const content = async () =>
        (await s.client.rpc("purchased_content", { target: s.p.id }).throwOnError()).data;
      expect(await content()).toBeNull();
      expect(await send("payment_intent.payment_failed")).toBe(200);
      expect(await s.order(target)).toMatchObject({
        state: "recusado",
        order_items: [{ access_grants: null }],
      });
      const eventId = "evt_" + crypto.randomUUID();
      expect(
        await Promise.all([
          send(paid, {}, 0, eventId),
          send(paid, {}, 0, eventId),
          send(paid),
        ]),
      ).toEqual([200, 200, 200]);
      expect(await send("payment_intent.payment_failed", {}, -60)).toBe(200);
      expect(
        await send(
          "checkout.session.expired",
          { status: "expired", payment_status: "unpaid" },
          -5,
        ),
      ).toBe(200);
      const order = await s.order(target);
      expect(order.state).toBe("aprovado");
      // Competing processors and the three overlapping deliveries above must
      // produce exactly one event, one inbox entry and one captured email.
      const manager = await s.user("administrador");
      const processBatch = () => manager.client.rpc("manage_automations").throwOnError();
      await Promise.all([processBatch(), processBatch()]);
      await Promise.all([processBatch(), processBatch()]);
      const { data: jobs } = await manager.client
        .from("automation_events")
        .select("id,kind,state,automation_runs(id),test_mail(subject)")
        .eq("order_id", target)
        .throwOnError();
      expect(jobs).toHaveLength(2);
      for (const job of jobs) {
        expect(job.state).toBe("concluido");
        expect(job.automation_runs).toHaveLength(1);
      }
      expect(jobs.find((j) => j.kind === "email")?.test_mail).toBeTruthy();
      expect(
        (await s.client.from("notifications").select().throwOnError()).data,
      ).toHaveLength(1);
      expect(
        (
          await manager.client
            .from("notifications")
            .select()
            .eq("recipient", s.id)
            .throwOnError()
        ).data,
      ).toEqual([]);
      expect(
        (await s.client.from("automation_events").select().throwOnError()).data,
      ).toEqual([]);
      expect((await s.client.rpc("manage_automations")).error).toBeTruthy();
      expect(order.order_items[0].access_grants).toBeTruthy();
      const { data: access } = await s.client
        .from("product_access")
        .select()
        .single()
        .throwOnError();
      expect(Date.parse(access.expires_at) - Date.parse(access.starts_at)).toBe(
        365 * 86400000,
      );
      await s.add();
      const [lesson] = await s.lessons(s.p.id);
      const args = { target: s.p.id, lesson, finish: true };
      const progress = async () =>
        (await s.client.rpc("student_library").throwOnError()).data[0];
      expect(
        (await s.client.rpc("record_lesson", { ...args, lesson: crypto.randomUUID() }))
          .error,
      ).toBeTruthy();
      await Promise.all(
        [1, 2].map(() => s.client.rpc("record_lesson", args).throwOnError()),
      );
      expect(await progress()).toMatchObject({
        active: true,
        total: 2,
        done: 1,
        last: lesson,
        completed: [lesson],
      });
      const renewed = (await s.place().throwOnError()).data;
      const next = events(renewed, (await s.prepare(renewed)).id);
      expect(await next.send(paid)).toBe(200);
      const again = await s.client
        .from("product_access")
        .select()
        .single()
        .throwOnError();
      expect(Date.parse(again.data.expires_at) - Date.parse(access.expires_at)).toBe(
        365 * 86400000,
      );
      await s.db
        .from("products")
        .update({ published: false })
        .eq("id", s.p.id)
        .throwOnError();
      expect(await content()).toMatchObject({
        kind: "curso",
        expires_at: again.data.expires_at,
      });
      const other = await s.student();
      expect((await other.client.rpc("record_lesson", args)).error).toBeTruthy();
      expect((await other.client.rpc("student_library")).data).toEqual([]);
      expect(await progress()).toMatchObject({ done: 1, last: lesson });
      expect(
        (await other.client.rpc("purchased_content", { target: s.p.id })).data,
      ).toBeNull();
      await s.db
        .from("product_access")
        .update({ starts_at: "2020-01-01T00:00:00Z", expires_at: "2020-01-02T00:00:00Z" })
        .eq("student_id", s.id)
        .throwOnError();
      expect(await content()).toBeNull();
      expect((await s.client.rpc("record_lesson", args)).error).toBeTruthy();
      expect(await progress()).toMatchObject({ active: false, done: 1, last: null });
      await s.db
        .from("products")
        .update({ published: true })
        .eq("id", s.p.id)
        .throwOnError();
      await s.add();
      const late = (await s.place().throwOnError()).data;
      const payment = events(late, (await s.prepare(late)).id);
      expect(await payment.send(paid)).toBe(200);
      const restored = await progress();
      expect(restored).toMatchObject({
        active: true,
        done: 1,
        last: lesson,
        completed: [lesson],
      });
      expect(
        Date.parse(restored.expires_at) - Date.parse((await s.order(late)).paid_at!),
      ).toBe(365 * 86400000);
    } finally {
      await s.cleanup();
    }
  },
);
local("expiração cancela e impede acesso, mesmo com recusa atrasada", async () => {
  const s = await setup();
  try {
    const order = (await s.place().throwOnError()).data;
    const { send } = events(order, (await s.prepare(order)).id);
    expect(
      await send("checkout.session.expired", {
        status: "expired",
        payment_status: "unpaid",
        payment_intent: null,
      }),
    ).toBe(200);
    await send("payment_intent.payment_failed", {}, -30);
    expect(await s.order(order)).toMatchObject({
      state: "cancelado",
      order_items: [{ access_grants: null }],
    });
  } finally {
    await s.cleanup();
  }
});
