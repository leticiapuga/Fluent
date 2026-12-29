import { T } from "@/components/language";
import type { Outline } from "@/modules/education/domain";
import { Progress, type library } from "./library";
import { record } from "./actions";
import { Visit } from "./visit";

export function Classroom({
  modules,
  item,
  selected,
}: {
  modules: Outline;
  item: Awaited<ReturnType<typeof library>>[number];
  selected?: string | string[];
}) {
  const list = modules.flatMap((module, i) =>
    module.lessons.map((lesson) => ({ lesson, module, i })),
  );
  const current =
    list.find((entry) => entry.lesson.id === (selected ?? item.last)) ?? list[0];
  if (!current)
    return (
      <p>
        <T>Não há aulas disponíveis.</T>
      </p>
    );
  const { lesson, module, i } = current;
  const index = list.indexOf(current);
  const completed = new Set(item.completed);
  const url = (id: string) => "/area/acesso/" + item.id + "?aula=" + id;
  return (
    <>
      <Visit course={item.id} lesson={lesson.id} />
      <Progress item={item} />
      <nav aria-label="Conteúdo do curso" className="grid gap-2">
        {modules.map((m, n) => (
          <details
            key={m.id}
            open={i === n}
            className="rounded-xl border border-border p-3"
          >
            <summary className="cursor-pointer break-words font-bold">
              <T>Módulo</T> {n + 1} · {m.title}
            </summary>
            <ol className="mt-2 grid gap-1">
              {m.lessons.map((l) => (
                <li key={l.id}>
                  <a
                    href={url(l.id)}
                    className="block break-words rounded-lg p-2 aria-[current=page]:bg-teal-50"
                    aria-current={l.id === lesson.id ? "page" : undefined}
                  >
                    {completed.has(l.id) ? "✓ " : ""}
                    {l.title}
                    {completed.has(l.id) && (
                      <span className="sr-only">
                        {" "}
                        <T>concluída</T>
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </nav>
      <article className="grid min-w-0 gap-4 break-words">
        <div>
          <p className="text-sm font-semibold text-primary">
            {module.title} <T>· Aula</T> {index + 1} <T>de</T> {list.length} ·{" "}
            {lesson.required ? "Obrigatória" : "Opcional"}
          </p>
          <h2>{lesson.title}</h2>
        </div>
        {lesson.description && <p>{lesson.description}</p>}
        {lesson.video && (
          <iframe
            src={lesson.video}
            className="aspect-video w-full rounded-xl"
            title={lesson.title}
            allowFullScreen
          />
        )}
        <p className="whitespace-pre-wrap leading-7">{lesson.text}</p>
        {lesson.files.map((file, n) => (
          <a key={file} href={"/area/arquivos/" + item.id + "/" + file}>
            <T>Baixar material</T> {n + 1} (PDF)
          </a>
        ))}
        {completed.has(lesson.id) ? (
          <p role="status" className="font-bold text-primary">
            <T>✓ Aula concluída</T>
          </p>
        ) : (
          <form action={record.bind(null, item.id, lesson.id, true)}>
            <button>
              <T>Marcar como concluída</T>
            </button>
          </form>
        )}
        <nav
          className="flex flex-wrap justify-between gap-3"
          aria-label="Navegação entre aulas"
        >
          {index > 0 && (
            <a href={url(list[index - 1].lesson.id)}>
              <T>← Aula anterior</T>
            </a>
          )}
          {index + 1 < list.length && (
            <a className="ml-auto" href={url(list[index + 1].lesson.id)}>
              <T>Próxima aula →</T>
            </a>
          )}
        </nav>
      </article>
    </>
  );
}
