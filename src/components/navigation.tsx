"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { Menu, X, ChevronDown, ShoppingCart } from "lucide-react";
import { logout } from "@/modules/identity/actions";
import { Brand } from "./ui/brand";
const links = [
  ["Início", "/"],
  ["Catálogo", "/catalogo"],
  ["Cursos", "/catalogo?tipo=curso"],
  ["E-books", "/catalogo?tipo=ebook"],
];
function Personal() {
  return (
    <>
      <Link href="/area">Minha área</Link>
      <Link href="/perfil">Meu perfil</Link>
      <Link href="/nova-senha">Alterar senha</Link>
      <form action={logout}>
        <button className="cursor-pointer">Sair</button>
      </form>
    </>
  );
}
export function Navigation({ name }: { name?: string }) {
  const path = usePathname();
  const types = useSearchParams().getAll("tipo");
  const active =
    path === "/catalogo" && types.length === 1 ? path + "?tipo=" + types[0] : path;
  const dialog = useRef<HTMLDialogElement>(null);
  const nav = links.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      aria-current={active === href ? "page" : undefined}
      className={active === href ? "text-primary underline underline-offset-8" : ""}
    >
      {label}
    </Link>
  ));
  const guest = (
    <>
      <Link href="/entrar">Entrar</Link>
      <Link className="btn" href="/cadastro">
        Criar conta
      </Link>
    </>
  );
  return (
    <header className="wrap flex items-center justify-between gap-4 py-5 font-semibold">
      <Brand />
      <nav aria-label="Principal" className="hidden items-center gap-7 lg:flex">
        {nav}
      </nav>
      <Link
        href="/carrinho"
        className="ml-auto grid size-11 place-items-center text-primary lg:ml-0"
        aria-label="Carrinho"
      >
        <ShoppingCart aria-hidden />
      </Link>
      <div className="hidden items-center gap-6 lg:flex">
        {name ? (
          <>
            <Link href="/area">Minha área</Link>
            <details
              className="relative"
              onKeyDown={(e) => {
                if (e.key === "Escape") e.currentTarget.open = false;
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget))
                  e.currentTarget.open = false;
              }}
            >
              <summary
                className="flex cursor-pointer items-center gap-2"
                aria-label="Opções da conta"
              >
                <span className="grid size-11 place-items-center rounded-full bg-lime">
                  {name.slice(0, 1).toUpperCase()}
                </span>
                <ChevronDown size={18} />
              </summary>
              <div
                className="absolute right-0 z-20 mt-2 grid w-52 gap-5 rounded-xl bg-white p-6 shadow-lg"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a"))
                    e.currentTarget.closest("details")!.open = false;
                }}
              >
                <Personal />
              </div>
            </details>
          </>
        ) : (
          guest
        )}
      </div>
      <button
        aria-label="Abrir menu"
        className="grid size-11 place-items-center lg:hidden"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu size={30} />
      </button>
      <dialog
        ref={dialog}
        className="ml-auto h-dvh max-h-none w-80 bg-background p-7 text-foreground backdrop:bg-black/40"
        aria-label="Menu principal"
      >
        <button
          aria-label="Fechar menu"
          className="ml-auto grid size-11 place-items-center"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <nav
          className="grid gap-6 pt-6"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) dialog.current?.close();
          }}
        >
          {nav}
          <hr />
          {name ? <Personal /> : guest}
        </nav>
      </dialog>
    </header>
  );
}
