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
export async function download(
  product: string,
  kind: Asset,
  id: string,
  expires?: string,
) {
  const path = assetPath(product, kind, id);
  const unavailable = () => new Response(null, { status: 404 });
  let data: Blob;
  if (kind === "cover") {
    const result = await bucket().download(path);
    if (!result.data) return unavailable();
    data = result.data;
  } else {
    // Keep the temporary URL server-side so copied links always recheck the session.
    const end = expires ? Date.parse(expires) : Date.now() + 60000;
    const ttl = Math.min(60, Math.floor((end - Date.now()) / 1000));
    if (!(ttl > 0)) return unavailable();
    const signed = await bucket().createSignedUrl(path, ttl);
    if (!signed.data || Date.now() >= end) return unavailable();
    const response = await fetch(signed.data.signedUrl, { cache: "no-store" });
    if (!response.ok) return unavailable();
    data = await response.blob();
    if (Date.now() >= end) return unavailable();
  }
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
