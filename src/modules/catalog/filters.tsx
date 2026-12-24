"use client";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { languages, levels, sorts, type Filters } from "./domain";
export function FiltersForm({ filters }: { filters: Filters }) {
  const [open, setOpen] = useState(false);
  return (
    <form
      action="/catalogo"
      method="get"
      role="search"
      className="grid gap-5 lg:contents"
    >
      <div className="col-span-full flex flex-wrap gap-3">
        <label className="relative flex min-w-0 flex-[1_1_320px] items-center">
          <span className="sr-only">Pesquisar produtos</span>
          <Search aria-hidden size={20} className="absolute left-4 text-muted" />
          <input
            name="q"
            type="search"
            maxLength={100}
            defaultValue={filters.q}
            placeholder="Pesquisar cursos e e-books"
            className="field w-full pl-12"
          />
        </label>
        <button className="btn flex-1 sm:flex-none">Pesquisar</button>
        <label className="flex min-w-0 flex-wrap items-center gap-2 font-medium">
          <span className="sr-only xl:not-sr-only">Ordenar por</span>
          <select
            name="ordem"
            className="field max-w-full"
            defaultValue={filters.ordem}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          >
            {Object.entries(sorts).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="outline-btn flex-1 lg:hidden"
          type="button"
          aria-controls="opcoes"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal aria-hidden size={18} />
          Filtros
        </button>
      </div>
      <div
        id="opcoes"
        className={
          (open ? "grid" : "hidden") +
          " content-start gap-5 rounded-2xl border border-border bg-white p-5 lg:grid"
        }
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl">Filtros</h2>
          <Link href="/catalogo" className="text-sm font-semibold text-primary underline">
            Limpar filtros
          </Link>
        </div>
        {(
          [
            ["idioma", "Idioma", languages],
            ["tipo", "Tipo", { curso: "Cursos", ebook: "E-books" }],
            ["nivel", "Nível", levels],
          ] as const
        ).map(([key, label, options]) => (
          <fieldset key={key}>
            <legend className="mb-2 font-semibold">{label}</legend>
            {Object.entries(options).map(([value, text]) => (
              <label
                className="flex cursor-pointer items-center gap-3 py-1.5 text-sm"
                key={value}
              >
                <input
                  type="checkbox"
                  name={key}
                  value={value}
                  defaultChecked={filters[key].includes(value)}
                  className="size-5 accent-primary"
                />
                {key === "nivel" ? value + " · " : ""}
                {text}
              </label>
            ))}
          </fieldset>
        ))}
        <button className="btn">Aplicar filtros</button>
      </div>
    </form>
  );
}
