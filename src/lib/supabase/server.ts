import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "../env";
export async function createClient() {
  const env = getSupabaseEnv();
  const store = await cookies();
  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => store.getAll(),
        // Operações que alteram cookies exigem Server Action ou Route Handler.
        setAll(items) {
          for (const { name, value, options } of items) store.set(name, value, options);
        },
      },
    },
  );
}
