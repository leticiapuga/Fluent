"use client";
import { useId, useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { categories } from "./domain";
import { useTranslate } from "@/components/language";

const list = Object.entries(categories);
export function CategorySelect() {
  const t = useTranslate();
  const id = useId();
  const [selected, select] = useState(-1);
  const [focus, move] = useState(0);
  const [open, toggle] = useState(false);
  const [invalid, markInvalid] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (open) options.current?.children[focus]?.scrollIntoView({ block: "nearest" });
  }, [open, focus]);
  useEffect(() => {
    const form = trigger.current?.form;
    if (!form || selected !== -1) return;
    function validate(event: Event) {
      event.preventDefault();
      markInvalid(true);
      trigger.current?.focus();
    }
    form.addEventListener("submit", validate);
    return () => form.removeEventListener("submit", validate);
  }, [selected]);
  function choose(index: number) {
    select(index);
    markInvalid(false);
    toggle(false);
    trigger.current?.focus();
  }
  function expand() {
    move(Math.max(0, selected));
    toggle(true);
  }
  return (
    <div
      className="relative grid min-w-0 gap-2"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
    >
      <label htmlFor={id} id={id + "-label"}>
        {t("Categoria")}
      </label>
      <input type="hidden" name="category_key" value={list[selected]?.[0] ?? ""} />
      <button
        ref={trigger}
        id={id}
        className="category-trigger"
        type="button"
        role="combobox"
        aria-labelledby={id + "-label"}
        aria-controls={id + "-list"}
        aria-expanded={open}
        aria-required
        aria-invalid={invalid}
        aria-describedby={invalid ? id + "-error" : undefined}
        aria-activedescendant={open ? id + "-" + focus : undefined}
        onClick={() => (open ? toggle(false) : expand())}
        onKeyDown={(e) => {
          if (e.key === "Escape" || e.key === "Tab") {
            toggle(false);
            return;
          }
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            if (!open) expand();
            if (e.key === "Home") move(0);
            else if (e.key === "End") move(list.length - 1);
            else if (open)
              move(
                Math.max(
                  0,
                  Math.min(list.length - 1, focus + (e.key === "ArrowDown" ? 1 : -1)),
                ),
              );
          } else if (open && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            choose(focus);
          }
        }}
      >
        {t(list[selected]?.[1] ?? "Escolha uma categoria")}
        <ChevronDown size={16} aria-hidden />
      </button>
      <ul
        ref={options}
        id={id + "-list"}
        role="listbox"
        aria-labelledby={id + "-label"}
        hidden={!open}
        className="absolute inset-x-0 top-full z-20 mt-1 max-h-[min(17rem,45dvh)] overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-lg"
      >
        {list.map(([key, name], index) => (
          <li
            role="option"
            aria-selected={selected === index}
            id={id + "-" + index}
            key={key}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(index)}
            className={
              "flex min-h-11 cursor-pointer items-center justify-between rounded-lg px-3 hover:bg-background aria-selected:bg-primary aria-selected:text-white " +
              (focus === index ? "bg-background font-semibold" : "")
            }
          >
            {t(name)}
            {selected === index && <Check size={16} aria-hidden />}
          </li>
        ))}
      </ul>
      {invalid && (
        <p id={id + "-error"} role="alert" className="text-red-700">
          {t("Escolha uma categoria")}
        </p>
      )}
    </div>
  );
}
