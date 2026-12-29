import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/env";
import { logError } from "@/lib/errors";
import { allowed, profile, type Profile } from "./domain";
const currentSession = cache(async () => {
  try {
    getSupabaseEnv();
  } catch {
    return "config" as const;
  }
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) return "sessao" as const;
  const { data } = await db
    .from("profiles")
    .select("id,full_name,role,active")
    .eq("id", user.id)
    .maybeSingle();
  const parsed = profile.safeParse(data);
  if (!parsed.success || !allowed(parsed.data)) return "bloqueado" as const;
  return { db, person: parsed.data, email: user.email };
});
export async function navigationRole() {
  try {
    const current = await currentSession();
    return typeof current === "string" ? undefined : current.person.role;
  } catch (error) {
    logError("navigation.account", error);
  }
}
export async function session(required?: Profile["role"]) {
  const current = await currentSession();
  if (typeof current === "string") redirect("/entrar?aviso=" + current);
  if (!allowed(current.person, required)) redirect("/area/" + current.person.role);
  return current;
}
