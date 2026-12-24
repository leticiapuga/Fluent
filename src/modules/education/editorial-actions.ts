"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { access } from "./access";
import { outline, complete } from "./domain";
import { upload, discard } from "./storage";

export async function saveOutline(
  id: string,
  revision: string | null,
  previous: string,
  form: FormData,
) {
  const { db, item } = await access(id, "professor");
  const submit = form.get("intent") === "submit";
  if (
    item.kind !== "curso" ||
    (revision !== null && !z.uuid().safeParse(revision).success)
  )
    return "Curso inválido.";
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("modules")));
  } catch {
    return "Estrutura inválida.";
  }
  const parsed = outline.safeParse(raw);
  if (!parsed.success)
    return "Revise módulos, títulos e links. Use vídeos HTTPS do YouTube ou Vimeo.";
  const modules = parsed.data;
  const added: string[] = [];
  try {
    for (const m of modules)
      for (const lesson of m.lessons) {
        const file = form.get(lesson.id);
        if (file instanceof File && file.name) {
          if (lesson.files.length >= 10) throw Error();
          const result = await upload(id, "lesson", file);
          added.push(result.path);
          lesson.files.push(result.id);
        }
      }
  } catch {
    await discard(added);
    return "Confira o PDF e o tamanho. São permitidos até dez materiais por aula.";
  }
  if (submit && !complete(modules)) {
    await discard(added);
    return "Para enviar, cada módulo precisa de aulas e cada aula precisa de texto, vídeo ou material.";
  }
  const { error } = await db.rpc("edit_course", {
    target: id,
    expected: revision,
    content: modules,
    submit_review: submit,
  });
  if (error) {
    if (error.code) await discard(added);
    return error.code === "40001"
      ? "Outra alteração já foi salva. Recarregue a página antes de editar."
      : "Não foi possível salvar. Confira os dados e seu vínculo.";
  }
  revalidatePath("/area/gestao", "layout");
  redirect("/area/gestao/" + id + "?aviso=" + (submit ? "enviado" : "salvo"));
}
export async function review(id: string, revision: string, form: FormData) {
  const { db } = await access(id, "administrador");
  const input = z
    .object({
      decision: z.enum(["aprovar", "rejeitar"]),
      reason: z.string().trim().max(1000),
    })
    .safeParse(Object.fromEntries(form));
  const path = "/area/gestao/" + id;
  if (
    !input.success ||
    !z.uuid().safeParse(revision).success ||
    (input.data.decision === "rejeitar" && !input.data.reason)
  )
    redirect(path + "?aviso=motivo");
  const { error } = await db.rpc("review_course", {
    target: id,
    expected: revision,
    approve: input.data.decision === "aprovar",
    justification: input.data.reason,
  });
  revalidatePath("/area/gestao", "layout");
  redirect(path + "?aviso=" + (error ? "falha" : "salvo"));
}
