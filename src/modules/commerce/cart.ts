import "server-only";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { cartIds, type Quote } from "./domain";
import { product } from "@/modules/catalog/domain";
import { logError } from "@/lib/errors";
const cookieName = "fluent-cart";
type DB = Awaited<ReturnType<typeof createClient>>;
export async function guestIds() {
  const raw = (await cookies()).get(cookieName)?.value;
  const ids = cartIds.safeParse(raw ? raw.split(",") : []);
  return ids.success ? [...new Set(ids.data)] : [];
}
export async function writeGuest(ids: string[]) {
  const jar = await cookies();
  if (!ids.length) {
    jar.delete(cookieName);
    return;
  }
  jar.set(cookieName, ids.join(","), {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.APP_URL?.startsWith("https://"),
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
export async function importCart(db: DB) {
  const ids = await guestIds();
  if (!ids.length) return false;
  const { error } = await db.rpc("change_cart", { add_ids: ids });
  if (error) {
    logError("cart.import", error);
    return false;
  }
  await writeGuest([]);
  return true;
}
export async function cartOwner() {
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return { db, role: "visitante" };
  const { data } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .eq("active", true)
    .maybeSingle();
  return { db, role: data?.role ?? "bloqueado" };
}
export async function readCart() {
  const { db, role } = await cartOwner();
  const ids: string[] =
    role === "visitante"
      ? await guestIds()
      : role === "aluno"
        ? (await db.from("cart_items").select("product_id").throwOnError()).data.map(
            (i) => i.product_id,
          )
        : [];
  const items = ids.length
    ? product
        .array()
        .parse(
          (
            await db
              .from("products")
              .select()
              .in("id", ids)
              .eq("published", true)
              .order("title")
              .throwOnError()
          ).data,
        )
    : [];
  const quote: Quote = {};
  let total = 0;
  for (const p of items) {
    total += p.price_cents;
    quote[p.id] = [p.price_cents, p.access_days];
  }
  const unavailable = ids.filter((id) => !Object.hasOwn(quote, id));
  return { items, total, quote, unavailable, role };
}
