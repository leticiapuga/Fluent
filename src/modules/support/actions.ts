"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { viewer, root } from "./server";
import { after } from "next/server";
import { config, drain } from "@/modules/automation/n8n";
function dispatch() {
  if (config())
    after(async () => {
      await drain(undefined, 2);
    });
}
import { edit, opening, settings } from "./domain";
export async function openTicket(form: FormData) {
  const { db, person } = await viewer();
  const input = opening.safeParse(Object.fromEntries(form));
  if (person.role !== "aluno" || !input.success) redirect(root + "?aviso=falha");
  const { data, error } = await db.rpc("open_ticket", input.data);
  if (error || !z.uuid().safeParse(data).success) redirect(root + "?aviso=falha");
  dispatch();
  redirect(root + "/" + data);
}
export async function configure(agent: string, form: FormData) {
  const { db, person } = await viewer();
  const input = settings.safeParse({
    agent,
    enabled: form.has("enabled"),
    skills: form.getAll("skills"),
  });
  if (person.role !== "administrador" || !input.success) redirect(root + "?aviso=falha");
  const { error } = await db.rpc("support_configure", input.data);
  if (!error) dispatch();
  redirect(root + "?aviso=" + (error ? "falha" : "salvo"));
}
export async function update(target: string, form: FormData) {
  const { db } = await viewer();
  if (!z.uuid().safeParse(target).success) redirect(root);
  const input = edit.safeParse({
    ...Object.fromEntries(form),
    destination: form.get("destination") || null,
  });
  const path = root + "/" + target;
  if (!input.success) redirect(path + "?aviso=falha");
  const { error } = await db.rpc("update_ticket", { target, ...input.data });
  redirect(path + "?aviso=" + (error ? "falha" : "salvo"));
}
