import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { download } from "@/modules/education/storage";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string; file: string }> },
) {
  const { id, file } = await params;
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(file).success)
    return new Response(null, { status: 404 });
  const db = await createClient();
  const { data } = await db
    .from("products")
    .select("id")
    .eq("id", id)
    .eq("cover_file", file)
    .maybeSingle();
  if (!data) return new Response(null, { status: 404 });
  return download(id, "cover", file);
}
