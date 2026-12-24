import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { outline } from "@/modules/education/domain";
const readable = z.object({
  title: z.string(),
  kind: z.enum(["curso", "ebook"]),
  expires_at: z.string(),
  file: z.uuid().nullable(),
  modules: outline.nullable(),
});
export async function entitlement(db: SupabaseClient, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await db.rpc("purchased_content", { target: id });
  if (error) throw Error("Consulta de acesso indisponível");
  return readable.nullable().parse(data);
}
