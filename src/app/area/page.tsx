import { redirect } from "next/navigation";
import { session } from "@/modules/identity/session";
export const dynamic = "force-dynamic";
export default async function Area() {
  const { person } = await session();
  redirect("/area/" + person.role);
}
