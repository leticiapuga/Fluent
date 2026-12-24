"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { session } from "@/modules/identity/session";
import { cartOwner, guestIds, writeGuest } from "./cart";
import { cartLimit, quoteSchema, type Quote } from "./domain";
import { ownedOrder } from "./orders";
import { checkout } from "@/modules/payments/checkout";
import { logError } from "@/lib/errors";
export async function changeCart(id: string, operation: "add" | "remove") {
  if (!z.uuid().safeParse(id).success || !["add", "remove"].includes(operation))
    redirect("/carrinho?erro=invalido");
  const { db, role } = await cartOwner();
  if (role !== "aluno" && role !== "visitante") redirect("/carrinho?erro=perfil");
  if (operation === "add") {
    const { data } = await db
      .from("products")
      .select("id")
      .eq("id", id)
      .eq("published", true)
      .maybeSingle();
    if (!data) redirect("/carrinho?erro=indisponivel");
  }
  if (role === "visitante") {
    const ids = new Set(await guestIds());
    if (operation === "add") ids.add(id);
    else ids.delete(id);
    if (ids.size > cartLimit) redirect("/carrinho?erro=limite");
    await writeGuest([...ids]);
  } else {
    const { error } = await db.rpc("change_cart", {
      add_ids: operation === "add" ? [id] : [],
      remove_id: operation === "remove" ? id : null,
    });
    if (error)
      redirect("/carrinho?erro=" + (error.code === "23514" ? "limite" : "invalido"));
  }
  redirect("/carrinho");
}
export async function placeOrder(key: string, quote: Quote) {
  const { db } = await session("aluno");
  const parsed = quoteSchema.safeParse(quote);
  if (!parsed.success || !z.uuid().safeParse(key).success)
    redirect("/carrinho?erro=invalido");
  const { data, error } = await db.rpc("place_order", {
    request_key: key,
    quote: parsed.data,
  });
  if (error || !data)
    redirect("/carrinho?erro=" + (error?.code === "23505" ? "pendente" : "alterado"));
  redirect("/area/pedidos/" + data);
}
export async function payment(id: string, cancel: boolean) {
  const order = await ownedOrder(id);
  const path = "/area/pedidos/" + order.id;
  let destination = path;
  try {
    destination = (await checkout(order, cancel === true)) ?? path;
  } catch (error) {
    logError("stripe.checkout", error);
    destination = path + "?erro=pagamento";
  }
  redirect(destination);
}
