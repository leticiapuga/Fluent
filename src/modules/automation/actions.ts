"use server";
import { z } from "zod";
import { session } from "@/modules/identity/session";
import { redirect } from "next/navigation";
import { answers, config, drain, eligible, modes, probeAll, service } from "./n8n";
const central = "/area/automacoes?aviso=";
export async function testConnection() {
  await session("administrador");
  redirect(central + ((await probeAll()) ? "conectado" : "semConexao"));
}
export async function saveMode(form: FormData) {
  await session("administrador");
  const mode = modes.parse(form.get("mode"));
  const kind = eligible.parse(form.get("kind"));
  if (mode !== "nativo" && !config()) redirect(central + "semConexao");
  const { error } = await service()
    .from("automation_modes")
    .update({ mode })
    .eq("kind", kind)
    .select("kind")
    .single();
  redirect(central + (error ? "falha" : "salvo"));
}
export async function reconcile(target: string, form: FormData) {
  const { db } = await session("administrador");
  const verified = answers.or(z.literal("ausente")).parse(form.get("verified"));
  if (form.get("checked") !== "on") redirect(central + "falha");
  const { error } = await db.rpc("reconcile_workflow", {
    target: z.uuid().parse(target),
    verified,
  });
  redirect(central + (error ? "falha" : "salvo"));
}
export async function processJobs(id: string | null) {
  const { db } = await session("administrador");
  const replay = z.uuid().nullable().parse(id);
  const { error } = await db.rpc("manage_automations", { replay });
  if (!error && !replay) await drain();
  redirect(
    "/area/automacoes?aviso=" + (error ? "falha" : replay ? "reagendado" : "processado"),
  );
}
export async function markRead(id: string) {
  const { db } = await session();
  const { error } = await db.rpc("read_notification", { target: z.uuid().parse(id) });
  redirect("/area/notificacoes" + (error ? "?aviso=falha" : ""));
}
