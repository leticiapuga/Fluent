"use client";
import { T } from "@/components/language";
import { useId, useRef } from "react";
import { BookOpen, X } from "lucide-react";
import { changeCart } from "@/modules/commerce/actions";
export function AccessDialog({
  id,
  title,
  renew = false,
  label = "Acessar produto",
}: {
  id: string;
  title: string;
  renew?: boolean;
  label?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  return (
    <>
      <button
        type="button"
        className="btn text-sm"
        onClick={() => ref.current?.showModal()}
      >
        <T>{label}</T>
      </button>
      <dialog
        ref={ref}
        aria-labelledby={heading}
        className="m-auto w-[min(92vw,28rem)] rounded-3xl bg-card p-6 text-foreground shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm sm:p-8"
      >
        <div className="flex items-center justify-between">
          <BookOpen className="text-primary" aria-hidden />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full"
            aria-label="Fechar"
            onClick={() => ref.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <h2 id={heading} className="my-3 wrap-anywhere text-2xl">
          {title}
        </h2>
        <p className="text-muted">
          <T>O acesso ao conteúdo será implementado em uma próxima versão do Fluent.</T>
        </p>
        {renew && (
          <form className="mt-6" action={changeCart.bind(null, id, "add")}>
            <button className="outline-btn w-full">
              <T>Renovar acesso</T>
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
