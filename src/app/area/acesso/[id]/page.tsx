import Link from "next/link";
import { session } from "@/modules/identity/session";
import { Panel } from "@/modules/identity/ui";
import { entitlement } from "@/modules/commerce/entitlement";
import { Lessons } from "@/modules/education/content";
import { dateTime } from "@/modules/commerce/domain";
export default async function AccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { db } = await session("aluno");
  const { id } = await params;
  const data = await entitlement(db, id);
  if (!data)
    return (
      <Panel title="Acesso indisponível" signed>
        <p>Você não tem acesso ativo a este produto.</p>
        <Link href="/area/pedidos">Meus pedidos</Link>
      </Panel>
    );
  return (
    <Panel title={data.title} signed>
      <p>Acesso válido até {dateTime(data.expires_at)}.</p>
      {data.file ? (
        <a href={"/area/arquivos/" + id + "/" + data.file}>Baixar e-book (PDF)</a>
      ) : data.modules ? (
        <Lessons id={id} modules={data.modules} />
      ) : (
        <p>
          O acesso está ativo. O material demonstrativo deste produto ainda não foi
          disponibilizado.
        </p>
      )}
      <Link href="/area/pedidos">Meus pedidos</Link>
    </Panel>
  );
}
