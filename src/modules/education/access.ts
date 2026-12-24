import "server-only";
import { notFound } from "next/navigation";
import { session } from "@/modules/identity/session";
import { z } from "zod";
import { staffProduct } from "./domain";
export async function staff() {
  const ctx = await session();
  if (!["professor", "administrador"].includes(ctx.person.role)) notFound();
  return ctx;
}
export async function access(id: string, required?: "administrador" | "professor") {
  const ctx = required ? await session(required) : await staff();
  if (!z.uuid().safeParse(id).success) notFound();
  const { db, person } = ctx;
  if (person.role === "professor") {
    const { data } = await db
      .from("course_teachers")
      .select("course_id")
      .eq("course_id", id)
      .eq("teacher_id", person.id)
      .maybeSingle();
    if (!data) notFound();
  }
  const { data } = await db.from("products").select().eq("id", id).maybeSingle();
  if (!data) notFound();
  return { ...ctx, item: staffProduct.parse(data) };
}
