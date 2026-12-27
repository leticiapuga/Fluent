import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { dateTime } from "@/modules/commerce/domain";
import { changeCart } from "@/modules/commerce/actions";

const entry = z.object({
  id: z.uuid(),
  title: z.string(),
  kind: z.enum(["curso", "ebook"]),
  active: z.boolean(),
  published: z.boolean(),
  expires_at: z.string(),
  total: z.int(),
  done: z.int(),
  last: z.uuid().nullable(),
  completed: z.array(z.uuid()),
});
type Entry = z.infer<typeof entry>;
export async function library(db: SupabaseClient) {
  const { data, error } = await db.rpc("student_library");
  if (error) throw Error("Biblioteca indisponível");
  return entry.array().parse(data);
}
export function Progress({ item }: { item: Entry }) {
  if (!item.total) return null;
  const percent = Math.floor((item.done * 100) / item.total);
  return (
    <div className="grid gap-1">
      <div className="flex justify-between gap-2 text-sm">
        <span>
          {item.done} de {item.total} aulas concluídas
        </span>
        <strong>{percent}%</strong>
      </div>
      <progress
        className="h-3 w-full accent-primary"
        aria-label={"Progresso de " + item.title}
        value={item.done}
        max={item.total}
      />
    </div>
  );
}
function Card({ item }: { item: Entry }) {
  return (
    <article className="grid min-w-0 gap-3 rounded-2xl border border-border bg-white p-4">
      <div>
        <span className="text-sm font-bold text-primary">
          {item.kind === "curso" ? "Curso" : "E-book"}
        </span>
        <h3 className="text-xl font-bold">{item.title}</h3>
      </div>
      <Progress item={item} />
      <p className="text-sm text-muted">
        {item.active ? "Acesso até" : "Acesso encerrado em"} {dateTime(item.expires_at)}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {item.active && (
          <Link prefetch={false} className="btn" href={"/area/acesso/" + item.id}>
            {item.kind === "ebook"
              ? "Abrir e-book"
              : item.last
                ? "Continuar curso"
                : "Iniciar curso"}
          </Link>
        )}
        {item.published ? (
          <form action={changeCart.bind(null, item.id, "add")}>
            <button type="submit" className="!bg-white !text-primary ring-1 ring-primary">
              Renovar acesso
            </button>
          </form>
        ) : (
          <small>Renovação indisponível</small>
        )}
      </div>
    </article>
  );
}
export async function Dashboard({ db }: { db: SupabaseClient }) {
  const all = await library(db),
    active = all.filter((i) => i.active),
    expired = all.filter((i) => !i.active);
  const recent = active.find((i) => i.last);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-deep p-5 text-white">
        {[
          ["Acessos ativos", active.length],
          ["Expirados", expired.length],
        ].map(([name, n]) => (
          <div key={name}>
            <strong className="block text-3xl text-lime">{n}</strong>
            {name}
          </div>
        ))}
      </div>
      <nav className="flex flex-wrap gap-4">
        <Link href="#biblioteca">Minha biblioteca</Link>
        <Link href="/area/pedidos">Meus pedidos</Link>
        <Link href="/carrinho">Carrinho</Link>
      </nav>
      {recent && (
        <section className="grid gap-3 rounded-xl bg-teal-50 p-4">
          <h2>Continue de onde parou</h2>
          <Link
            prefetch={false}
            className="break-words font-bold"
            href={"/area/acesso/" + recent.id}
          >
            {recent.title}
          </Link>
          <Progress item={recent} />
        </section>
      )}
      <section id="biblioteca" className="grid gap-4">
        <h2>Minha biblioteca</h2>
        {!all.length ? (
          <p>
            Seus cursos e e-books aparecerão aqui após a confirmação do pagamento.{" "}
            <Link href="/catalogo">Explorar catálogo</Link>
          </p>
        ) : (
          <>
            <p className="text-sm text-muted">
              Ao renovar pelo carrinho, os novos dias são somados ao prazo restante. Se o
              acesso já expirou, o novo prazo começa na confirmação do pagamento. Seu
              progresso fica salvo.
            </p>
            {[active, expired].map((items, index) => (
              <section className="grid gap-3" key={index}>
                <h3 className="font-bold">
                  {index ? "Expirados" : "Ativos"} ({items.length})
                </h3>
                {items.map((item) => (
                  <Card key={item.id} item={item} />
                ))}
              </section>
            ))}
          </>
        )}
      </section>
    </>
  );
}
