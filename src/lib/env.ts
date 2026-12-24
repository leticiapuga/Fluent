import { z } from "zod";
import { ConfigurationError } from "./errors";

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .trim()
    .regex(/^sb_publishable_[\w-]+$/),
});
export function getSupabaseEnv(
  values: Record<string, string | undefined> = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  },
) {
  const result = schema.safeParse(values);
  if (!result.success)
    throw new ConfigurationError(
      result.error.issues.map((issue) => issue.path.join(".")),
    );
  return result.data;
}
