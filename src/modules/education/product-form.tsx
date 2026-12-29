"use client";
import { T } from "@/components/language";
import { startTransition, useActionState, useState } from "react";
import { languages, kinds, levels } from "@/modules/catalog/domain";
import { saveProduct } from "./product-actions";
import { type StaffProduct } from "./domain";
export function ProductForm({ item }: { item?: StaffProduct }) {
  const [course, setCourse] = useState(!item || item.kind === "curso");
  const [error, action, busy] = useActionState(
    saveProduct.bind(null, item?.id ?? ""),
    "",
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => action(form));
      }}
    >
      <label>
        <T>Título</T>
        <input name="title" required maxLength={150} defaultValue={item?.title} />
      </label>
      <label>
        <T>Endereço (slug)</T>
        <input
          name="slug"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          maxLength={160}
          defaultValue={item?.slug}
          placeholder="ingles-para-viagens"
        />
      </label>
      <label>
        <T>Resumo</T>
        <textarea name="summary" required maxLength={250} defaultValue={item?.summary} />
      </label>
      <label>
        <T>Descrição completa</T>
        <textarea
          name="description"
          rows={5}
          required
          maxLength={12000}
          defaultValue={item?.description}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        {item ? (
          <p>
            <T>Formato</T>
            <br />
            <strong>{kinds[item.kind]}</strong>
            <input type="hidden" name="kind" value={item.kind} />
          </p>
        ) : (
          <label>
            <T>Formato</T>
            <select name="kind" onChange={(e) => setCourse(e.target.value === "curso")}>
              {Object.entries(kinds).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          <T>Idioma</T>
          <select name="language" defaultValue={item?.language}>
            {Object.entries(languages).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          <T>Nível</T>
          <select name="level" defaultValue={item?.level}>
            {Object.keys(levels).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <T>Preço (R$)</T>
          <input
            name="price_cents"
            inputMode="decimal"
            required
            placeholder="149,90"
            defaultValue={item && (item.price_cents / 100).toFixed(2).replace(".", ",")}
          />
        </label>
        <label>
          <T>Acesso em dias</T>
          <input
            type="number"
            min={1}
            name="access_days"
            required
            key={String(course)}
            readOnly={course}
            defaultValue={course ? 365 : item?.access_days}
          />
        </label>
      </div>
      <label>
        <T>Capa padrão</T>
        <select name="cover" defaultValue={item?.cover ?? 0}>
          {[
            "Londres",
            "Madri",
            "Nova York",
            "Barcelona",
            "São Francisco",
            "Cartagena",
            "Sydney",
            "Buenos Aires",
            "Big Ben",
            "Cidade do México",
            "Ônibus londrino",
            "Sevilha",
          ].map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
      </label>
      {!item && (
        <p>
          <T>
            O produto será criado fora da loja. Depois, envie os arquivos e escolha quando
            publicar.
          </T>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Salvando…" : "Salvar produto"}</button>
    </form>
  );
}
