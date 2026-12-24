import { spawnSync } from "node:child_process";
if (
  process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321" ||
  !process.env.SUPABASE_SECRET_KEY
)
  throw Error("Use o Supabase local");
process.env.FLUENT_LOCAL_TESTS = "1";
for (const args of [
  ["node_modules/vitest/vitest.mjs", "run"],
  ["node_modules/next/dist/bin/next", "build"],
  ["node_modules/@playwright/test/cli.js", "test", "--workers=1"],
]) {
  const { status } = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (status !== 0) process.exit(1);
}
