import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";
import { assetPath, validateFile, type Asset } from "./files";
import { logError } from "@/lib/errors";
function bucket() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key?.startsWith("sb_secret_")) throw Error("Storage indisponível");
  return createClient(getSupabaseEnv().NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  }).storage.from("fluent-files");
}
export async function upload(product: string, kind: Asset, file: File) {
  const bytes = await validateFile(file, kind);
  const id = crypto.randomUUID();
  const path = assetPath(product, kind, id);
  const { error } = await bucket().upload(path, bytes, {
    contentType: kind === "cover" ? "image/webp" : "application/pdf",
    upsert: false,
  });
  if (error) {
    logError("education.upload", error);
    throw Error("Falha no envio");
  }
  return { id, path };
}
export async function discard(paths: string[]) {
  if (!paths.length) return;
  const { error } = await bucket().remove(paths);
  if (error) logError("education.cleanup", error);
}
export async function download(product: string, kind: Asset, id: string) {
  const { data, error } = await bucket().download(assetPath(product, kind, id));
  if (error) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": kind === "cover" ? "image/webp" : "application/pdf",
      "Content-Disposition":
        kind === "cover" ? "inline" : 'attachment; filename="fluent-' + id + '.pdf"',
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
