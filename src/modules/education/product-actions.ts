"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { session } from "@/modules/identity/session";
import { commercial } from "./domain";
import { access } from "./access";
import { upload, discard } from "./storage";

function finish(id: string, code = "salvo"): never {
  revalidatePath("/", "layout");
  redirect("/area/gestao/" + id + "?aviso=" + code);
}
export async function saveProduct(id: string, previous: string, form: FormData) {
  const { db } = await session("administrador");
  const values = commercial.safeParse(Object.fromEntries(form));
  if (!values.success)
    return "Revise os campos, o endereço, o preço e a duração. Use valores positivos e até duas casas decimais.";
  const { kind, ...fields } = values.data;
  if (id) {
    const { item } = await access(id, "administrador");
    if (item.kind !== kind) return "O formato original deve ser mantido.";
  }
  const query = id
    ? db.from("products").update(fields).eq("id", id)
    : db.from("products").insert(values.data);
  const { data, error } = await query.select("id").single();
  if (error)
    return error.code === "23505"
      ? "Este endereço já pertence a outro produto."
      : "Não foi possível salvar o produto.";
  finish(data.id);
}
export async function publish(id: string, form: FormData) {
  const { item, db } = await access(id, "administrador");
  const next = z.enum(["sim", "nao"]).safeParse(form.get("publicar"));
  if (!next.success) finish(id, "falha");
  const publish = next.data === "sim";
  if (publish && item.kind === "ebook") {
    const { data } = await db
      .from("ebook_files")
      .select("file_id")
      .eq("product_id", id)
      .maybeSingle();
    if (!data) finish(id, "pdf");
  }
  const { error } = await db
    .from("products")
    .update({ published: publish })
    .eq("id", id)
    .select("id")
    .single();
  finish(id, error ? "falha" : "salvo");
}
export async function assign(id: string, form: FormData) {
  const { item, db } = await access(id, "administrador");
  const input = z
    .object({ teacher: z.uuid(), operation: z.enum(["vincular", "remover"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success || item.kind !== "curso") finish(id, "falha");
  const row = { course_id: id, teacher_id: input.data.teacher };
  const table = db.from("course_teachers");
  const { error } = await (input.data.operation === "vincular"
    ? table.insert(row)
    : table.delete().match(row));
  finish(id, error ? "falha" : "salvo");
}
export async function asset(id: string, form: FormData) {
  const { db, item } = await access(id, "administrador");
  const type = form.get("tipo");
  if (type === "reset") {
    const { error } = await db
      .from("products")
      .update({ cover_file: null })
      .eq("id", id)
      .select("id")
      .single();
    finish(id, error ? "falha" : "salvo");
  }
  const file = form.get("arquivo");
  if (
    !(file instanceof File) ||
    (type !== "cover" && type !== "book") ||
    (type === "book" && item.kind !== "ebook")
  )
    finish(id, "arquivo");
  const saved = await upload(id, type, file).catch(() => null);
  if (!saved) finish(id, "arquivo");
  const { error } =
    type === "cover"
      ? await db
          .from("products")
          .update({ cover_file: saved.id })
          .eq("id", id)
          .select("id")
          .single()
      : await db
          .from("ebook_files")
          .upsert({ product_id: id, file_id: saved.id })
          .select("file_id")
          .single();
  if (error) {
    if (error.code) await discard([saved.path]);
    finish(id, "falha");
  }
  finish(id);
}
