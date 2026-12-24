import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/env";
import { allowed, profile, type Profile } from "./domain";
export async function session(required?: Profile["role"]) {
  try {
    getSupabaseEnv();
  } catch {
    redirect("/entrar?aviso=config");
  }
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) redirect("/entrar?aviso=sessao");
  const { data } = await db
    .from("profiles")
    .select("id,full_name,role,active")
    .eq("id", user.id)
    .maybeSingle();
  const parsed = profile.safeParse(data);
  if (!parsed.success || !allowed(parsed.data)) redirect("/entrar?aviso=bloqueado");
  if (!allowed(parsed.data, required)) redirect("/area/" + parsed.data.role);
  return { db, person: parsed.data, email: user.email };
}
