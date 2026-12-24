import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";
import { product, pageSize, type Filters } from "./domain";
import { logError } from "@/lib/errors";
function catalog() {
  const env = getSupabaseEnv();
  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }) },
    },
  );
}
export async function featured() {
  try {
    const { data, error } = await catalog()
      .from("products")
      .select()
      .eq("published", true)
      .not("featured_rank", "is", null)
      .order("featured_rank")
      .order("slug")
      .limit(3);
    if (error) throw error;
    return product.array().parse(data);
  } catch (error) {
    logError("catalog.featured", error);
    return null;
  }
}
export async function search(filters: Filters) {
  const { q, idioma, tipo, nivel, ordem, pagina } = filters;
  const start = (pagina - 1) * pageSize;
  const { data, error, count } = await catalog()
    .rpc(
      "search_products",
      { term: q, languages: idioma, kinds: tipo, levels: nivel, sorting: ordem },
      { count: "exact" },
    )
    .range(start, start + pageSize - 1);
  if (error && error.code === "PGRST103" && pagina > 1) return null;
  if (error || count === null) throw new Error("Consulta indisponível");
  return {
    items: product.array().parse(data),
    total: count,
    pages: Math.ceil(count / pageSize),
  };
}
export async function findProduct(slug: string) {
  if (!/^[a-z0-9-]{1,160}$/.test(slug)) return null;
  const { data, error } = await catalog()
    .from("products")
    .select()
    .eq("published", true)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error("Consulta indisponível");
  return data ? product.parse(data) : null;
}
