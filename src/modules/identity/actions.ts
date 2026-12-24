"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient as adminClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { session } from "./session";
import { importCart } from "@/modules/commerce/cart";
import {
  email,
  fullName,
  registration,
  login,
  passwords,
  invitation,
  statusChange,
} from "./domain";

function fields(form: FormData) {
  return Object.fromEntries([...form].filter(([key]) => !key.startsWith("$ACTION_")));
}
function message(path: string, code: string): never {
  redirect(path + "?aviso=" + code);
}
function settings() {
  try {
    return getSupabaseEnv();
  } catch {
    message("/entrar", "config");
  }
}
async function client() {
  settings();
  return createClient();
}

export async function register(form: FormData) {
  const result = registration.safeParse(fields(form));
  if (!result.success) message("/cadastro", "dados");
  const { nome, email, senha } = result.data;
  const db = await client();
  const { data, error } = await db.auth.signUp({
    email,
    password: senha,
    options: { data: { full_name: nome } },
  });
  if (error && !["user_already_exists", "email_exists"].includes(error.code ?? ""))
    message("/cadastro", "falha");
  if (data.session) redirect((await importCart(db)) ? "/carrinho" : "/area");
  message("/entrar", "cadastro");
}

export async function signIn(form: FormData) {
  const input = login.safeParse(fields(form));
  if (!input.success) message("/entrar", "login");
  const db = await client();
  const { data, error } = await db.auth.signInWithPassword({
    email: input.data.email,
    password: input.data.senha,
  });
  if (error || !data.user) message("/entrar", "login");
  const { data: account } = await db
    .from("profiles")
    .select("active,role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!account?.active) {
    await db.auth.signOut({ scope: "local" });
    message("/entrar", "bloqueado");
  }
  if (account.role === "aluno" && (await importCart(db))) redirect("/carrinho");
  redirect("/area");
}
export async function logout() {
  const db = await client();
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) message("/entrar", "falha");
  redirect("/entrar");
}
export async function recover(form: FormData) {
  const input = email.safeParse(form.get("email"));
  if (!input.success) message("/recuperar", "email");
  const db = await client();
  const { error } = await db.auth.resetPasswordForEmail(input.data);
  if (error && error.status && error.status >= 500) message("/recuperar", "falha");
  message("/entrar", "recuperar");
}
export async function confirm(form: FormData) {
  const input = z
    .object({
      tipo: z.enum(["signup", "invite", "recovery"]),
      token: z.string().min(16).max(256),
    })
    .safeParse(fields(form));
  if (!input.success) message("/entrar", "link");
  const db = await client();
  const { error } = await db.auth.verifyOtp({
    type: input.data.tipo,
    token_hash: input.data.token,
  });
  if (error) message("/entrar", "link");
  if (input.data.tipo === "signup" && (await importCart(db))) redirect("/carrinho");
  redirect(input.data.tipo === "signup" ? "/area" : "/nova-senha");
}
export async function newPassword(form: FormData) {
  const { db } = await session();
  const input = passwords.safeParse(fields(form));
  if (!input.success) message("/nova-senha", "dados");
  const { error } = await db.auth.updateUser({ password: input.data.senha });
  if (error) message("/nova-senha", "falha");
  message("/perfil", "salvo");
}
export async function edit(form: FormData) {
  const { db, person } = await session();
  const input = z.object({ nome: fullName }).strict().safeParse(fields(form));
  if (!input.success) message("/perfil", "nome");
  const { error } = await db
    .from("profiles")
    .update({ full_name: input.data.nome })
    .eq("id", person.id)
    .select("id")
    .single();
  message("/perfil", error ? "falha" : "salvo");
}
const admin = "/area/administrador";
export async function invite(form: FormData) {
  const { db } = await session("administrador");
  const input = invitation.strict().safeParse(fields(form));
  if (!input.success) message(admin, "dados");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key || !/^sb_secret_[\w-]+$/.test(key)) message(admin, "segredo");
  const service = adminClient(settings().NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await service.auth.admin.inviteUserByEmail(input.data.email, {
    data: { full_name: input.data.nome },
  });
  if (error || !data.user) message(admin, "conviteErro");
  const saved = await db.rpc("manage_account", {
    target: data.user.id,
    invitation_role: input.data.perfil,
  });
  message(admin, saved.error ? "parcial" : "convidado");
}
export async function changeStatus(form: FormData) {
  const { db, person } = await session("administrador");
  const input = statusChange.strict().safeParse(fields(form));
  if (!input.success || input.data.id === person.id) message(admin, "falha");
  const { error } = await db.rpc("manage_account", {
    target: input.data.id,
    enabled: input.data.ativo === "true",
  });
  message(admin, error ? "falha" : "salvo");
}
