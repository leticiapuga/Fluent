import "server-only";
import { session } from "@/modules/identity/session";
import { redirect } from "next/navigation";
import { z } from "zod";
import { settings } from "./domain";
export const root = "/area/atendimento";
export async function viewer() {
  const context = await session();
  if (context.person.role === "professor") redirect("/area");
  return context;
}
export async function team({ db, person }: Awaited<ReturnType<typeof viewer>>) {
  if (person.role !== "administrador") return [];
  const { data } = await db
    .from("profiles")
    .select("id,full_name,active,support_agents(available,categories)")
    .eq("role", "atendente")
    .order("full_name")
    .throwOnError();
  return z
    .array(
      z.object({
        id: z.uuid(),
        full_name: z.string(),
        active: z.boolean(),
        support_agents: z
          .object({ available: z.boolean(), categories: settings.shape.skills })
          .nullable(),
      }),
    )
    .parse(data);
}
