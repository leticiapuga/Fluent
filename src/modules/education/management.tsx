import { T } from "@/components/language";
import { Cover } from "@/modules/catalog/cards";
import { assign, asset, publish } from "./product-actions";
import { ProductForm } from "./product-form";
import { type StaffProduct } from "./domain";
import { session } from "@/modules/identity/session";
import Link from "next/link";
import { FileInput } from "./file-input";
function Upload({ id, kind }: { id: string; kind: "cover" | "book" }) {
  const cover = kind === "cover";
  return (
    <form action={asset.bind(null, id)}>
      <input type="hidden" name="tipo" value={kind} />
      <label>
        {cover ? "Imagem de capa (JPEG, PNG ou WebP até 2 MB)" : "E-book (PDF até 3 MB)"}
        <FileInput cover={cover} />
      </label>
      <button>{cover ? "Enviar capa" : "Enviar e-book"}</button>
    </form>
  );
}
export async function Management({ item }: { item: StaffProduct }) {
  const { db } = await session("administrador");
  const { id } = item;
  const course = item.kind === "curso";
  const { data: book, error } = await db
    .from("ebook_files")
    .select("file_id")
    .eq("product_id", id)
    .maybeSingle();
  if (error) throw Error("Arquivo indisponível");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <strong>{item.published ? "Publicado na loja" : "Fora da loja"}</strong>
        {item.published && (
          <Link href={"/catalogo/" + item.slug}>
            <T>Ver na loja</T>
          </Link>
        )}
        <form action={publish.bind(null, id)}>
          <button name="publicar" value={item.published ? "nao" : "sim"}>
            {item.published ? "Despublicar" : "Publicar na loja"}
          </button>
        </form>
      </div>
      <details>
        <summary className="mb-4 font-bold text-primary">
          <T>Editar produto, preço e acesso</T>
        </summary>
        <ProductForm item={item} />
      </details>
      <details>
        <summary className="mb-4 font-bold text-primary">
          <T>Gerenciar capa</T>
        </summary>
        <div className="grid gap-4">
          <Cover item={item} />
          <Upload id={id} kind="cover" />
          {item.cover_file && (
            <form action={asset.bind(null, id)}>
              <button name="tipo" value="reset">
                <T>Restaurar capa padrão</T>
              </button>
            </form>
          )}
        </div>
      </details>
      {course ? (
        <Teachers id={id} />
      ) : (
        <>
          <h2>
            <T>Arquivo privado</T>
          </h2>
          {book && (
            <a href={"/area/arquivos/" + id + "/" + book.file_id}>
              <T>Baixar PDF atual</T>
            </a>
          )}
          <Upload id={id} kind="book" />
        </>
      )}
    </>
  );
}
async function Teachers({ id }: { id: string }) {
  const { db } = await session("administrador");
  const [people, links] = await Promise.all([
    db
      .from("profiles")
      .select("id,full_name,active")
      .eq("role", "professor")
      .order("full_name"),
    db.from("course_teachers").select("teacher_id").eq("course_id", id),
  ]);
  if (people.error || links.error) throw Error("Falha ao listar professores");
  const assigned = new Set(links.data.map((row) => row.teacher_id));
  const options = people.data.filter((p) => p.active && !assigned.has(p.id));
  return (
    <section className="grid gap-4">
      <h2>
        <T>Professores vinculados</T>
      </h2>
      {!assigned.size && (
        <p>
          <T>Nenhum professor vinculado.</T>
        </p>
      )}
      {people.data
        .filter((p) => assigned.has(p.id))
        .map((p) => (
          <form
            key={p.id}
            className="!flex flex-wrap items-center justify-between"
            action={assign.bind(null, id)}
          >
            <input type="hidden" name="teacher" value={p.id} />
            <span className="break-all">
              {p.full_name} · {p.id.slice(0, 8)}
            </span>
            <button name="operation" value="remover">
              <T>Desvincular</T>
            </button>
          </form>
        ))}
      {options.length ? (
        <form action={assign.bind(null, id)}>
          <label>
            <T>Professor</T>
            <select name="teacher" required defaultValue="">
              <option value="" disabled>
                <T>Selecione um professor</T>
              </option>
              {options.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} · {p.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </label>
          <button name="operation" value="vincular">
            <T>Vincular professor</T>
          </button>
        </form>
      ) : (
        <p>
          <T>Não há outros professores ativos disponíveis.</T>
        </p>
      )}
    </section>
  );
}
