"use server";
import { session } from "@/modules/identity/session";
import { z } from "zod";
import { redirect } from "next/navigation";
export async function record(target: string, lesson: string, finish: boolean) {
  const { db } = await session("aluno");
  const input = z
    .object({ target: z.uuid(), lesson: z.uuid(), finish: z.boolean() })
    .parse({ target, lesson, finish });
  const { error } = await db.rpc("record_lesson", input);
  if (error) redirect("/area/aluno?aviso=falha");
  if (finish) redirect("/area/acesso/" + target + "?aula=" + lesson);
}
