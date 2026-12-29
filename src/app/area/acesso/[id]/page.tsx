import { T } from "@/components/language";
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
        <p>
          <T>Você não tem acesso ativo a este produto.</T>
        </p>
        <Link href="/area/aluno#biblioteca">
          <T>Minha biblioteca</T>
        </Link>
        <Link href="/area/pedidos">
          <T>Meus pedidos</T>
        </Link>
      </Panel>
    );
  return (
    <Panel title={data.title} signed>
      <p>
        <T>Acesso válido até</T> {dateTime(data.expires_at)}.
      </p>
      {data.file ? (
        <a href={"/area/arquivos/" + id + "/" + data.file}>
          <T>Baixar e-book (PDF)</T>
        </a>
      ) : data.modules ? (
        <Classroom
          item={item}
          modules={data.modules}
          selected={(await searchParams).aula}
        />
      ) : (
        <p>
          <T>
            O acesso está ativo. O material demonstrativo deste produto ainda não foi
            disponibilizado.
          </T>
        </p>
      )}
      <Link prefetch={false} href="/area/aluno#biblioteca">
        <T>Minha biblioteca</T>
      </Link>
      <Link href="/area/pedidos">
        <T>Meus pedidos</T>
      </Link>
    </Panel>
  );
}
