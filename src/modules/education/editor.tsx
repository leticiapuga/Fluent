"use client";
import { startTransition, useActionState, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { embed, move, type Outline, type Lesson } from "./domain";
import { saveOutline } from "./editorial-actions";

function Arrows({
  index,
  total,
  change,
  label,
}: {
  index: number;
  total: number;
  change: (step: number) => void;
  label: string;
}) {
  return (
    <div className="flex gap-2">
      {[-1, 1].map((step) => (
        <button
          key={step}
          type="button"
          disabled={index + step < 0 || index + step >= total}
          aria-label={(step === 1 ? "Descer " : "Subir ") + label}
          onClick={() => change(step)}
        >
          {step === 1 ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
        </button>
      ))}
    </div>
  );
}
export function Editor({
  id,
  initial,
  revision,
}: {
  id: string;
  initial: Outline;
  revision: string | null;
}) {
  const [modules, setModules] = useState(initial);
  const [error, act, busy] = useActionState(saveOutline.bind(null, id, revision), "");
  const [sizeError, setSizeError] = useState("");
  function update(index: number, patch: Partial<Outline[number]>) {
    setModules(modules.map((m, i) => (index === i ? { ...m, ...patch } : m)));
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(
          e.currentTarget,
          (e.nativeEvent as SubmitEvent).submitter,
        );
        for (const [key, value] of Array.from(form)) {
          if (value instanceof File && !value.name) {
            form.delete(key);
            continue;
          }
          if (
            value instanceof File &&
            value.name &&
            (!value.size || value.size > 3145728)
          ) {
            setSizeError("Selecione um PDF não vazio de até 3 MB.");
            return;
          }
        }
        const bytes = Array.from(form.values()).reduce<number>(
          (n, v) => n + (v instanceof File ? v.size : new Blob([v]).size),
          0,
        );
        if (bytes > 3800000) {
          setSizeError(
            "Salve os arquivos em etapas. O total por envio deve ser inferior a 3,8 MB.",
          );
        } else {
          setSizeError("");
          startTransition(() => act(form));
        }
      }}
    >
      <input type="hidden" name="modules" value={JSON.stringify(modules)} />
      <fieldset disabled={busy} className="grid min-w-0 gap-6">
        {modules.map((m, i) => {
          const lessons = m.lessons;
          return (
            <section
              className="grid min-w-0 gap-4 rounded-xl border border-border p-4"
              key={m.id}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl">Módulo {i + 1}</h3>
                <Arrows
                  label={"módulo " + (i + 1)}
                  index={i}
                  total={modules.length}
                  change={(step) => setModules(move(modules, i, step))}
                />
              </div>
              <label>
                Título do módulo
                <input
                  required
                  maxLength={120}
                  value={m.title}
                  onChange={(e) => update(i, { title: e.target.value })}
                />
              </label>
              {lessons.map((l, j) => {
                const edit = (patch: Partial<Lesson>) =>
                  update(i, {
                    lessons: lessons.map((lesson) =>
                      lesson.id === l.id ? { ...l, ...patch } : lesson,
                    ),
                  });
                const preview = embed(l.video);
                return (
                  <fieldset
                    key={l.id}
                    className="grid min-w-0 gap-4 rounded-xl bg-background p-4"
                  >
                    <legend className="font-bold">
                      Aula {i + 1}.{j + 1}
                    </legend>
                    <Arrows
                      label={"aula " + (j + 1)}
                      index={j}
                      total={lessons.length}
                      change={(step) => update(i, { lessons: move(lessons, j, step) })}
                    />
                    <label>
                      Título da aula
                      <input
                        required
                        maxLength={120}
                        value={l.title}
                        onChange={(e) => edit({ title: e.target.value })}
                      />
                    </label>
                    <label>
                      Descrição da aula
                      <textarea
                        maxLength={500}
                        value={l.description}
                        onChange={(e) => edit({ description: e.target.value })}
                      />
                    </label>
                    <label>
                      Texto da aula
                      <textarea
                        rows={5}
                        maxLength={20000}
                        value={l.text}
                        onChange={(e) => edit({ text: e.target.value })}
                      />
                    </label>
                    <label>
                      Vídeo do YouTube ou Vimeo
                      <input
                        type="url"
                        placeholder="https://"
                        maxLength={500}
                        value={l.video}
                        onChange={(e) => edit({ video: e.target.value })}
                      />
                    </label>
                    {preview === null ? (
                      <p role="alert">Use um link HTTPS de vídeo do YouTube ou Vimeo.</p>
                    ) : preview ? (
                      <iframe
                        className="aspect-video w-full"
                        loading="lazy"
                        src={preview}
                        title={"Prévia da aula " + (j + 1)}
                        allowFullScreen
                      />
                    ) : null}
                    <label className="!flex items-center">
                      <input
                        className="!size-5 accent-primary"
                        type="checkbox"
                        checked={l.required}
                        onChange={(e) => edit({ required: e.target.checked })}
                      />
                      Obrigatória
                    </label>
                    {l.files.map((file, n) => (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2"
                        key={file}
                      >
                        <a href={"/area/arquivos/" + id + "/" + file}>
                          Material {n + 1} (PDF)
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            edit({ files: l.files.filter((f) => f !== file) })
                          }
                        >
                          Retirar do rascunho
                        </button>
                      </div>
                    ))}
                    {l.files.length < 10 && (
                      <label>
                        Adicionar material (PDF até 3 MB)
                        <input type="file" accept=".pdf" name={l.id} />
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        update(i, { lessons: lessons.filter((v) => v.id !== l.id) })
                      }
                    >
                      Remover aula do rascunho
                    </button>
                  </fieldset>
                );
              })}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={lessons.length >= 100}
                  onClick={() =>
                    update(i, {
                      lessons: [
                        ...lessons,
                        {
                          id: crypto.randomUUID(),
                          title: "",
                          description: "",
                          text: "",
                          required: true,
                          files: [],
                          video: "",
                        },
                      ],
                    })
                  }
                >
                  Adicionar aula
                </button>
                <button
                  type="button"
                  onClick={() => setModules(modules.filter((v) => v.id !== m.id))}
                >
                  Remover módulo
                </button>
              </div>
            </section>
          );
        })}
        <button
          type="button"
          disabled={modules.length >= 50}
          onClick={() =>
            setModules([...modules, { id: crypto.randomUUID(), title: "", lessons: [] }])
          }
        >
          Adicionar módulo
        </button>
      </fieldset>
      {(sizeError || error) && <p role="alert">{sizeError || error}</p>}
      <div className="flex flex-wrap gap-3">
        <button disabled={busy || !modules.length} name="intent" value="draft">
          Salvar rascunho
        </button>
        <button disabled={busy || !modules.length} name="intent" value="submit">
          Enviar para aprovação
        </button>
      </div>
    </form>
  );
}
