"use client";
import { T, useTranslate } from "@/components/language";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Menu, X, ShoppingCart, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { Brand } from "./ui/brand";
import { AccountLinks } from "./account-links";
import type { Profile } from "@/modules/identity/domain";
const links = [
  ["Início", "/"],
  ["Catálogo", "/catalogo"],
  ["Carrinho", "/carrinho"],
];
export function Navigation({ role }: { role?: Profile["role"] }) {
  const t = useTranslate();
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const nav = links.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      aria-current={path === href ? "page" : undefined}
      className="aria-[current=page]:font-extrabold aria-[current=page]:text-primary"
    >
      {t(label)}
    </Link>
  ));
  const guest = (
    <>
      <Link href="/entrar">
        <T>Entrar</T>
      </Link>
      <Link className="btn" href="/cadastro">
        <T>Criar conta</T>
      </Link>
    </>
  );
  return (
    <header>
      {role && (
        <div
          data-sidebar={collapsed ? "compact" : "full"}
          className={
            "fixed inset-y-0 left-0 z-30 hidden overflow-y-auto border-r border-border bg-white py-5 lg:block " +
            (collapsed ? "w-20 px-3" : "w-64 px-4")
          }
        >
          <div className="mb-6 flex items-center justify-between">
            {!collapsed && <Brand />}
            <button
              className="grid size-11 place-items-center rounded-xl text-primary hover:bg-teal-50"
              aria-expanded={!collapsed}
              aria-label={t(collapsed ? "Expandir menu" : "Recolher menu")}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </button>
          </div>
          <nav aria-label={t("Principal")} className="grid gap-6">
            <AccountLinks role={role} collapsed={collapsed} />
          </nav>
        </div>
      )}
      <div
        className={
          "store-menu border-b border-border bg-white font-semibold " +
          (role ? "lg:hidden" : "")
        }
      >
        <div className="wrap flex items-center justify-between gap-3 py-3">
          <Brand />
          {!role && (
            <nav
              aria-label={t("Principal")}
              className="hidden items-center gap-7 lg:flex"
            >
              {nav}
            </nav>
          )}
          {role && (
            <Link
              href="/carrinho"
              className="ml-auto grid size-11 place-items-center"
              aria-label={t("Carrinho")}
            >
              <ShoppingCart aria-hidden />
            </Link>
          )}
          <div className="hidden items-center gap-4 whitespace-nowrap lg:flex">
            {!role && guest}
          </div>
          <button
            aria-label={t("Abrir menu")}
            className="grid size-11 place-items-center lg:hidden"
            aria-expanded={open}
            onClick={() => {
              setOpen(true);
              dialog.current?.showModal();
            }}
          >
            <Menu size={30} />
          </button>
        </div>
      </div>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        className={
          "h-dvh max-h-none w-80 bg-white p-5 text-foreground backdrop:bg-black/40 " +
          (role ? "mr-auto" : "ml-auto")
        }
        aria-label={t("Menu principal")}
      >
        <button
          aria-label={t("Fechar menu")}
          className="ml-auto grid size-11 place-items-center"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {open && (
          <nav
            className={
              role
                ? "grid gap-6 pt-3"
                : "store-menu grid gap-1 pt-3 font-semibold [&_a]:flex [&_a]:min-h-11 [&_a]:items-center"
            }
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a,button")) dialog.current?.close();
            }}
          >
            {role ? (
              <AccountLinks role={role} />
            ) : (
              <>
                {nav}
                <hr />
                {guest}
              </>
            )}
          </nav>
        )}
      </dialog>
    </header>
  );
}
