"use client";
import { T, useTranslate } from "@/components/language";
import Link from "next/link";
import { ArrowDownUp, ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { languages, levels, sorts, type Filters } from "./domain";

const groups = [
  ["idioma", "Idioma", languages],
  ["tipo", "Formato", { curso: "Cursos", ebook: "E-books" }],
  ["nivel", "Nível", levels],
] as const;

export function FiltersForm({ filters }: { filters: Filters }) {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(filters);
  const [menu, setMenu] = useState<(typeof groups)[number][0] | null>(null);
  const activeGroup = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    function dismiss(event: PointerEvent) {
      if (!activeGroup.current?.contains(event.target as Node)) setMenu(null);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [menu]);
  const count = groups.reduce((n, [key]) => n + selected[key].length, 0);
  return (
    <form
      action="/catalogo"
      method="get"
      role="search"
      className="min-w-0 rounded-3xl border border-border bg-white p-4 shadow-sm sm:p-5 lg:px-6"
    >
      <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[1fr_auto_auto] lg:grid-cols-[1fr_auto]">
        <div className="col-span-2 flex min-w-0 items-center gap-2 rounded-2xl bg-background p-1.5 pl-3 ring-1 ring-border focus-within:ring-2 focus-within:ring-primary sm:col-span-1 sm:pl-4">
          <Search aria-hidden size={19} className="hidden shrink-0 text-muted md:block" />
          <input
            name="q"
            type="search"
            maxLength={100}
            aria-label={t("Pesquisar produtos")}
            value={selected.q}
            onChange={(e) => setSelected({ ...selected, q: e.currentTarget.value })}
            placeholder={t("Buscar no catálogo")}
            className="h-10 min-w-0 flex-1 bg-transparent text-base placeholder:text-muted focus-visible:shadow-none focus-visible:outline-none"
          />
          <button
            className="btn !min-h-10 !px-3 sm:!px-5 transition-colors duration-200"
            aria-label={t("Pesquisar")}
          >
            <span className="hidden md:block">
              <T>Pesquisar</T>
            </span>
            <Search aria-hidden className="md:hidden" size={18} />
          </button>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="opcoes"
          onClick={() => setOpen(!open)}
          className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-50 px-2 text-sm font-bold text-deep lg:hidden"
        >
          <SlidersHorizontal size={17} aria-hidden />
          <T>Filtros</T>
          {count > 0 && (
            <span className="rounded-full bg-primary px-2 text-xs leading-5 text-white">
              {count}
            </span>
          )}
        </button>
        <label className="relative flex min-w-0 items-center text-sm font-semibold">
          <ArrowDownUp
            aria-hidden
            size={16}
            className="pointer-events-none absolute left-3 hidden text-primary sm:block"
          />
          <span className="sr-only">
            <T>Ordenar por</T>
          </span>
          <select
            name="ordem"
            className="catalog-sort min-h-11 w-full cursor-pointer appearance-none rounded-xl border border-border bg-white pl-2 pr-6 text-sm text-deep transition-colors duration-200 hover:border-primary hover:bg-teal-50 sm:w-44 sm:pl-10"
            defaultValue={filters.ordem}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          >
            {Object.entries(sorts).map(([value, label]) => (
              <option key={value} value={value}>
                {t(label)}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden
            size={16}
            className="pointer-events-none absolute right-2 text-primary"
          />
        </label>
      </div>
      <div
        id="opcoes"
        className={
          (open ? "grid" : "hidden") +
          " mt-3 gap-3 lg:grid lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-start"
        }
      >
        {groups.map(([key, label, options]) => {
          const expanded = menu === key;
          const values = selected[key];
          const first = Object.entries(options).find(([value]) => value === values[0]);
          return (
            <div
              key={key}
              ref={expanded ? activeGroup : null}
              className="relative min-w-0"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null);
              }}
              onKeyDown={(event) => {
                if (expanded && event.key === "Escape") {
                  setMenu(null);
                  event.currentTarget.querySelector("button")?.focus();
                }
              }}
            >
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={"opcoes-" + key}
                onClick={() => setMenu(expanded ? null : key)}
                className={
                  "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors duration-200 hover:border-primary hover:bg-teal-50 " +
                  (expanded || values.length
                    ? "border-primary bg-teal-50 text-deep"
                    : "border-border bg-white")
                }
              >
                <span className="truncate">
                  {t(label)}
                  {first &&
                    (values.length > 1
                      ? " (" + values.length + ")"
                      : " · " + (key === "nivel" ? first[0] : t(first[1])))}
                </span>
                <ChevronDown
                  aria-hidden
                  size={16}
                  className={
                    "ml-auto shrink-0 text-primary transition-transform duration-200 " +
                    (expanded ? "rotate-180" : "")
                  }
                />
              </button>
              <fieldset
                hidden={!expanded}
                id={"opcoes-" + key}
                className="mt-2 min-w-0 rounded-xl border border-border bg-white p-1.5 lg:absolute lg:z-30 lg:w-full lg:min-w-64 lg:shadow-lg"
              >
                <legend className="sr-only">{t(label)}</legend>
                {Object.entries(options).map(([value, text]) => (
                  <label
                    key={value}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-200 hover:bg-teal-50 has-checked:bg-teal-50 has-checked:font-semibold has-checked:text-deep"
                  >
                    <input
                      type="checkbox"
                      name={key}
                      value={value}
                      checked={values.includes(value)}
                      onChange={(e) =>
                        setSelected({
                          ...selected,
                          [key]: e.target.checked
                            ? [...values, value]
                            : values.filter((v) => v !== value),
                        })
                      }
                      className="size-4 shrink-0 cursor-pointer accent-primary"
                    />
                    {key === "nivel" ? value + " · " + t(text) : t(text)}
                  </label>
                ))}
              </fieldset>
            </div>
          );
        })}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href="/catalogo"
            onClick={() =>
              setSelected({ ...filters, q: "", idioma: [], tipo: [], nivel: [] })
            }
            className="py-2 text-sm font-semibold text-muted transition-colors duration-200 hover:text-coral-deep hover:no-underline"
          >
            <T>Limpar filtros</T>
          </Link>
          <button className="btn !min-h-10 !px-4 text-sm transition-colors duration-200">
            <T>Aplicar filtros</T>
          </button>
        </div>
      </div>
    </form>
  );
}
