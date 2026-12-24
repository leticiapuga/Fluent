import Link from "next/link";
import { session } from "@/modules/identity/session";
import { Panel, type Query } from "@/modules/identity/ui";
import { access } from "@/modules/education/access";
import { ProductForm } from "@/modules/education/product-form";
import { Content } from "@/modules/education/content";
import { Management } from "@/modules/education/management";
import { version } from "@/modules/education/domain";
export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Query;
}) {
  const { id } = await params;
  const back = <Link href="/area/gestao">Voltar à lista</Link>;
  if (id === "novo") {
    await session("administrador");
    return (
      <Panel signed title="Novo produto">
        {back}
        <ProductForm />
      </Panel>
    );
  }
  const { db, person, item } = await access(id);
  const admin = person.role === "administrador";
  async function latest(approved = false) {
    let q = db.from("course_versions").select().eq("course_id", id);
    if (approved) q = q.eq("state", "aprovado");
    const { data, error } = await q
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw Error("Falha ao consultar versões");
    return version.nullable().parse(data);
  }
  const current = item.kind === "curso" ? await latest() : null;
  const approved = current && current.state !== "aprovado" ? await latest(true) : null;
  return (
    <Panel signed title={item.title} code={(await searchParams).aviso}>
      {back}
      {admin && <Management item={item} />}
      {item.kind === "curso" && (
        <Content admin={admin} id={id} current={current} approved={approved} />
      )}
    </Panel>
  );
}
