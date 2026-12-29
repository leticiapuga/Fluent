import { T } from "@/components/language";
import { BookOpen, CalendarDays, FileText } from "lucide-react";
import { Notice } from "@/modules/identity/ui";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { dateTime } from "@/modules/commerce/domain";
import { AccessDialog } from "./access-dialog";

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
          {item.done} <T>de</T> {item.total} <T>aulas concluídas</T>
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
    <article className="flex min-w-0 flex-col gap-4 rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-6">
      <div>
        <span
          className={
            "mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold " +
            (item.kind === "curso"
              ? "bg-teal-50 text-deep"
              : "bg-orange-100 text-orange-950")
          }
        >
          {item.kind === "curso" ? (
            <BookOpen size={16} aria-hidden />
          ) : (
            <FileText size={16} aria-hidden />
          )}
          <T>{item.kind === "curso" ? "Curso" : "E-book"}</T>
        </span>
        <h3 className="text-xl font-bold wrap-anywhere">{item.title}</h3>
      </div>
      <Progress item={item} />
      <p className="mt-auto flex items-center gap-2 text-sm text-muted">
        <CalendarDays size={16} aria-hidden className="shrink-0" />
        <T>{item.active ? "Acesso até" : "Acesso encerrado em"}</T>{" "}
        {dateTime(item.expires_at)}
      </p>
      <AccessDialog
        id={item.id}
        title={item.title}
        renew={item.published}
        label={
          !item.active
            ? "Detalhes do acesso"
            : item.kind === "ebook"
              ? "Abrir e-book"
              : item.last
                ? "Continuar curso"
                : "Iniciar curso"
        }
      />
    </article>
  );
}
export async function Dashboard({
  db,
  name,
  code,
}: {
  db: SupabaseClient;
  name: string;
  code: unknown;
}) {
  const all = await library(db);
  const active = all.filter((i) => i.active);
  const expired = all.filter((i) => !i.active);
  const courses = all.filter((i) => i.kind === "curso");
  const completed = courses.filter((i) => i.total > 0 && i.done === i.total);
  const expiring = [...active]
    .sort((a, b) => Date.parse(a.expires_at) - Date.parse(b.expires_at))
    .slice(0, 3);
  return (
    <>
      <main
        id="conteudo"
        className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-5 py-7 sm:px-8 sm:py-10"
      >
        <Notice code={code} />
        <h1 className="wrap-anywhere text-3xl sm:text-4xl">
          <T>Olá,</T> {name}!
        </h1>
        <section
          aria-label="Resumo de estudos"
          className="rounded-3xl bg-deep p-6 text-white sm:p-8"
        >
          <h2 className="text-2xl">
            <T>Seu espaço de estudos</T>
          </h2>
          <dl className="my-6 grid gap-4 sm:grid-cols-3">
            {[
              ["Cursos comprados", courses.length],
              ["Cursos concluídos", completed.length],
              ["E-books comprados", all.length - courses.length],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-2 sm:flex-col-reverse sm:items-start"
              >
                <dt className="text-sm">
                  <T>{String(label)}</T>
                </dt>
                <dd className="font-display text-3xl font-extrabold text-lime sm:text-4xl">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          {expiring.length > 0 && (
            <div className="border-t border-white/25 pt-5">
              <h3 className="mb-3 font-semibold">
                <T>Próximos vencimentos</T>
              </h3>
              <ul className="grid gap-2">
                {expiring.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span className="wrap-anywhere">{item.title}</span>
                    <time dateTime={item.expires_at}>{dateTime(item.expires_at)}</time>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <section id="biblioteca" className="mt-3 grid grid-cols-1 gap-5">
          <h2 className="text-2xl sm:text-3xl">
            <T>Minha biblioteca</T>
          </h2>
          {!all.length && (
            <p className="rounded-2xl border border-dashed border-border bg-white p-6 text-muted">
              <T>
                Seus cursos e e-books aparecerão aqui após a confirmação do pagamento.
              </T>
            </p>
          )}
          {[active, expired].map(
            (items, index) =>
              items.length > 0 && (
                <section key={index} className="grid grid-cols-1 gap-4">
                  <h3 className="flex items-center gap-2 text-base">
                    <span
                      aria-hidden
                      className={
                        "size-2 rounded-full " + (index ? "bg-coral" : "bg-primary")
                      }
                    />
                    <T>{index ? "Expirados" : "Ativos"}</T> ({items.length})
                  </h3>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
                    {items.map((item) => (
                      <Card key={item.id} item={item} />
                    ))}
                  </div>
                </section>
              ),
          )}
          {!!all.length && (
            <details className="text-sm text-muted">
              <summary className="py-3 font-semibold text-primary">
                <T>Como funciona a renovação?</T>
              </summary>
              <T>
                Ao renovar pelo carrinho, os novos dias são somados ao prazo restante. Se
                o acesso já expirou, o novo prazo começa na confirmação do pagamento. Seu
                progresso fica salvo.
              </T>
            </details>
          )}
        </section>
      </main>
    </>
  );
}
