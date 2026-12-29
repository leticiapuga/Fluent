"use client";

import Link from "next/link";
import {
  Bell,
  ChartColumn,
  CircleUserRound,
  GraduationCap,
  Headphones,
  House,
  Settings,
  LayoutDashboard,
  BookOpen,
  ChartNoAxesCombined,
  LogOut,
  ReceiptText,
  ShoppingCart,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import type { Profile } from "@/modules/identity/domain";
import { logout } from "@/modules/identity/actions";

import { useTranslate } from "./language";
type Item = [string, string, LucideIcon];
export function AccountLinks({
  role,
  collapsed = false,
}: {
  role: Profile["role"];
  collapsed?: boolean;
}) {
  const path = usePathname();
  const items: Item[] = [
    ["/", "Início", House],
    ["/catalogo", "Catálogo", BookOpen],
    role === "aluno"
      ? ["/area/aluno", "Meu progresso", ChartNoAxesCombined]
      : ["/area/" + role, "Minha área", LayoutDashboard],
    role === "aluno"
      ? ["/area/pedidos", "Meus pedidos", ReceiptText]
      : ["/area/indicadores", "Indicadores", ChartColumn],
  ];
  if (role === "professor") items.push(["/area/gestao", "Meus cursos", GraduationCap]);
  if (role === "administrador")
    items.push(
      ["/area/gestao", "Produtos e revisões", GraduationCap],
      ["/area/automacoes", "Central de automações", Workflow],
    );
  if (role !== "professor")
    items.push(["/area/atendimento", "Central de atendimento", Headphones]);
  items.push(
    ["/area/notificacoes", "Notificações", Bell],
    ["/carrinho", "Carrinho", ShoppingCart],
    ["/perfil", "Meu perfil", CircleUserRound],
    ["/area/configuracoes", "Configurações", Settings],
  );
  const t = useTranslate();
  const exit = t("Sair");
  const base =
    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-200 " +
    (collapsed ? "justify-center " : "");
  return (
    <div className="grid gap-1">
      {items.map(([href, pt, Icon]) => {
        const text = t(pt);
        const current =
          path === href ||
          path.startsWith(href + "/") ||
          (href === "/area/aluno" && path.startsWith("/area/acesso/")) ||
          (href === "/perfil" && path === "/nova-senha") ||
          (href === "/carrinho" && path === "/checkout");
        return (
          <Link
            key={href}
            href={href}
            title={text}
            aria-current={current ? "page" : undefined}
            className={
              base +
              "hover:bg-teal-50 hover:text-(color:--menu-hover-text) hover:no-underline aria-[current=page]:bg-primary aria-[current=page]:text-white"
            }
          >
            <Icon size={19} aria-hidden className="shrink-0" />
            <span className={collapsed ? "sr-only" : ""}>{text}</span>
          </Link>
        );
      })}
      <form className="mt-3 border-t border-border pt-3" action={logout}>
        <button
          title={exit}
          className={base + "hover:bg-orange-50 hover:text-coral-deep"}
        >
          <LogOut size={19} aria-hidden />
          <span className={collapsed ? "sr-only" : ""}>{exit}</span>
        </button>
      </form>
    </div>
  );
}
