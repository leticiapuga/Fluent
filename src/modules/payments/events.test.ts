import { expect, it } from "vitest";
import Stripe from "stripe";
import { sandboxKey } from "./config";
import { verifyEvent } from "./events";
import { money } from "../commerce/domain";
const secret = "whsec_" + crypto.randomUUID().replaceAll("-", "");
const payload = JSON.stringify({
  id: "evt_test",
  livemode: false,
  type: "unrelated",
  data: { object: {} },
});
it("recusa segredo de produção e valores fracionários", () => {
  expect(sandboxKey.safeParse("sk_live_" + crypto.randomUUID()).success).toBe(false);
  expect(money(100001)).toBe("R$ 1.000,01");
  expect(() => money(1.01)).toThrow();
});
it("recusa corpo alterado e assinatura antiga", () => {
  const valid = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  expect(verifyEvent(payload, valid, secret)).toBeNull();
  expect(() => verifyEvent(payload + " ", valid, secret)).toThrow();
  const old = Stripe.webhooks.generateTestHeaderString({
    payload,
    secret,
    timestamp: Math.floor(Date.now() / 1000) - 1000,
  });
  expect(() => verifyEvent(payload, old, secret)).toThrow();
});
it("recusa até eventos assinados em modo real", () => {
  const live = payload.replace("false", "true");
  expect(() =>
    verifyEvent(
      live,
      Stripe.webhooks.generateTestHeaderString({ payload: live, secret }),
      secret,
    ),
  ).toThrow();
});
