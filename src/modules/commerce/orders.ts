import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { session } from "@/modules/identity/session";
import { orderSchema, orderQuery } from "./domain";
export async function ownedOrder(id: string) {
  const { db, person } = await session("aluno");
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await db
    .from("orders")
    .select(orderQuery)
    .eq("id", id)
    .eq("student_id", person.id)
    .maybeSingle();
  if (error) throw Error("Pedido indisponível");
  if (!data) notFound();
  return orderSchema.parse(data);
}
