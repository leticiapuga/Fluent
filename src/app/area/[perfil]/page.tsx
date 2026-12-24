import { notFound } from "next/navigation";
import { role } from "@/modules/identity/domain";
import { session } from "@/modules/identity/session";
import { Panel, type Query } from "@/modules/identity/ui";
import { Accounts } from "@/modules/identity/accounts";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ perfil: string }>;
  searchParams: Query;
}) {
  const parsed = role.safeParse((await params).perfil);
  if (!parsed.success) notFound();
  const { person } = await session(parsed.data);
  const { aviso, pagina } = await searchParams;
  return (
    <Panel signed title={"Área do " + person.role} code={aviso}>
      <p className="break-words">Olá, {person.full_name}!</p>
      {person.role === "administrador" && <Accounts page={Number(pagina)} />}
    </Panel>
  );
}
