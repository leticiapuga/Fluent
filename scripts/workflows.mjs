import { config, drain } from "../src/modules/automation/n8n.ts";
try {
  if (!config()) throw Error();
  console.log("Eventos processados", await drain(undefined, 10));
} catch {
  console.error(
    "Confira as configurações do n8n e do Supabase e o histórico da central.",
  );
  process.exitCode = 1;
}
