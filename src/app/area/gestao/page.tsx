import Link from "next/link";
import { Panel, type Query } from "@/modules/identity/ui";
import { staff } from "@/modules/education/access";
import { staffProduct } from "@/modules/education/domain";
import { price, kinds } from "@/modules/catalog/domain";
import { z } from "zod";
export default async function ManagementPage({ searchParams }: { searchParams: Query }) {
  const { db, person } = await staff();
  const admin = person.role === "administrador";
  const params = await searchParams;
  const page = z.coerce.number().int().min(1).max(50000).catch(1).parse(params.pagina);
  const pending = admin && params.fila === "revisao";
  const start = (page - 1) * 12;
  const origin = "/area/gestao";
  const url = origin + "?" + (pending ? "fila=revisao&" : "") + "pagina=";
  let query = db
    .from("products")
    .select(
      pending
        ? "*,course_versions!inner(state)"
        : admin
          ? "*"
          : "*,course_teachers!inner(teacher_id)",
    );
  if (!admin) query = query.eq("course_teachers.teacher_id", person.id);
  if (pending) query = query.eq("course_versions.state", "aguardando");
  const { data, error } = await query
    .order("title")
    .order("id")
    .range(start, start + 12);
  if (error) throw Error("Falha ao consultar produtos");
  const items = staffProduct.array().parse(data);
  return (
    <Panel signed title={admin ? "Produtos e revisões" : "Meus cursos"}>
      {admin && (
        <nav className="flex flex-wrap items-center gap-5">
          <Link className="btn" href={origin + "/novo"}>
            Novo produto
          </Link>
          <Link href={origin}>Todos os produtos</Link>
          <Link href={origin + "?fila=revisao"}>Aguardando aprovação</Link>
        </nav>
      )}
      {pending && <h2>Fila de revisão</h2>}
      {items.length === 0 && (
        <p>
          {pending
            ? "Nenhum envio pendente."
            : admin
              ? "Nenhum produto nesta página."
              : "Nenhum curso vinculado nesta página."}
        </p>
      )}
      <ul>
        {items.slice(0, 12).map((item) => (
          <li key={item.id} className="border-t border-border py-4">
            <Link
              href={origin + "/" + item.id + (pending ? "#conteudo" : "")}
              className="break-words text-lg font-bold"
            >
              {item.title}
            </Link>
            <p className="text-sm text-muted">
              {kinds[item.kind]} · {item.level}
              {admin &&
                " · " +
                  price(item) +
                  " · " +
                  (item.published ? "Publicado" : "Fora da loja")}
            </p>
          </li>
        ))}
      </ul>
      <nav className="flex gap-6">
        {page > 1 && <Link href={url + (page - 1)}>Anterior</Link>}
        {items.length > 12 && <Link href={url + (page + 1)}>Próxima</Link>}
      </nav>
    </Panel>
  );
}
