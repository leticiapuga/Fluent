import { z } from "zod";
export const sandboxKey = z.string().regex(/^sk_test_[A-Za-z0-9]{12,}$/);
export const signingKey = z.string().regex(/^whsec_[A-Za-z0-9_]{12,}$/);
const origin = z.url().refine((value) => {
  const u = new URL(value);
  return (
    value === u.origin &&
    (u.protocol === "https:" ||
      (u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname)))
  );
});
export function paymentConfig() {
  const result = z
    .object({
      STRIPE_SECRET_KEY: sandboxKey,
      STRIPE_WEBHOOK_SECRET: signingKey,
      APP_URL: origin,
    })
    .safeParse(process.env);
  return result.success ? result.data : null;
}
