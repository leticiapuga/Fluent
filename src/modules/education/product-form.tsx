"use client";
import { startTransition, useActionState } from "react";
import { languages, kinds, levels } from "@/modules/catalog/domain";
import { saveProduct } from "./product-actions";
import { type StaffProduct } from "./domain";
export function ProductForm({ item }: { item?: StaffProduct }) {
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
        Título
        <input name="title" required maxLength={150} defaultValue={item?.title} />
      </label>
      <label>
        Endereço (slug)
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
        Resumo
        <textarea name="summary" required maxLength={250} defaultValue={item?.summary} />
      </label>
      <label>
        Descrição completa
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
            Formato
            <br />
            <strong>{kinds[item.kind]}</strong>
            <input type="hidden" name="kind" value={item.kind} />
          </p>
        ) : (
          <label>
            Formato
            <select name="kind">
              {Object.entries(kinds).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Idioma
          <select name="language" defaultValue={item?.language}>
            {Object.entries(languages).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nível
          <select name="level" defaultValue={item?.level}>
            {Object.keys(levels).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          Preço (R$)
          <input
            name="price_cents"
            inputMode="decimal"
            required
            placeholder="149,90"
            defaultValue={item && (item.price_cents / 100).toFixed(2).replace(".", ",")}
          />
        </label>
        <label>
          Acesso em dias
          <input
            type="number"
            min={1}
            name="access_days"
            required
            defaultValue={item?.access_days}
          />
        </label>
      </div>
      <label>
        Capa padrão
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
          O produto será criado fora da loja. Depois, envie os arquivos e escolha quando
          publicar.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Salvando…" : "Salvar produto"}</button>
    </form>
  );
}
