"use server";
import { z } from "zod";
import { session } from "@/modules/identity/session";
import { redirect } from "next/navigation";
export async function processJobs(id: string | null) {
  const { db } = await session("administrador");
  const replay = z.uuid().nullable().parse(id);
  const { error } = await db.rpc("manage_automations", { replay });
  redirect(
    "/area/automacoes?aviso=" + (error ? "falha" : replay ? "reagendado" : "processado"),
  );
}
export async function markRead(id: string) {
  const { db } = await session();
  const { error } = await db.rpc("read_notification", { target: z.uuid().parse(id) });
  redirect("/area/notificacoes" + (error ? "?aviso=falha" : ""));
}
