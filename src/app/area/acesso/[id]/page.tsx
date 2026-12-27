import Link from "next/link";
import { session } from "@/modules/identity/session";
import { Panel } from "@/modules/identity/ui";
import { entitlement } from "@/modules/commerce/entitlement";
import { Classroom } from "@/modules/learning/classroom";
import { library } from "@/modules/learning/library";
import { dateTime } from "@/modules/commerce/domain";
export default async function AccessPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ aula?: string | string[] }>;
  params: Promise<{ id: string }>;
}) {
  const { db } = await session("aluno");
  const { id } = await params;
  const data = await entitlement(db, id);
  const item =
    data && (await library(db)).find((entry) => entry.id === id && entry.active);
  if (!data || !item)
    return (
      <Panel title="Acesso indisponível" signed>
        <p>Você não tem acesso ativo a este produto.</p>
        <Link href="/area/aluno#biblioteca">Minha biblioteca</Link>
        <Link href="/area/pedidos">Meus pedidos</Link>
      </Panel>
    );
  return (
    <Panel title={data.title} signed>
      <p>Acesso válido até {dateTime(data.expires_at)}.</p>
      {data.file ? (
        <a href={"/area/arquivos/" + id + "/" + data.file}>Baixar e-book (PDF)</a>
      ) : data.modules ? (
        <Classroom
          item={item}
          modules={data.modules}
          selected={(await searchParams).aula}
        />
      ) : (
        <p>
          O acesso está ativo. O material demonstrativo deste produto ainda não foi
          disponibilizado.
        </p>
      )}
      <Link prefetch={false} href="/area/aluno#biblioteca">
        Minha biblioteca
      </Link>
      <Link href="/area/pedidos">Meus pedidos</Link>
    </Panel>
  );
}
