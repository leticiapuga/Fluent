import { T } from "@/components/language";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { type Product, languages, kinds, price } from "./domain";
export function Cover({ item }: { item: Product }) {
  const index = item.cover;
  return (
    <div
      aria-hidden
      className="aspect-[1.86] rounded-xl bg-cover"
      style={
        item.cover_file
          ? {
              backgroundImage: "url(/capas/" + item.id + "/" + item.cover_file + ")",
              backgroundPosition: "center",
            }
          : {
              backgroundImage: "url(/destinos.webp)",
              backgroundSize: "300% 400%",
              backgroundPosition:
                (index % 3) * 50 + "% " + (Math.floor(index / 3) * 100) / 3 + "%",
            }
      }
    />
  );
}
export function ProductCard({ item, query = "" }: { item: Product; query?: string }) {
  return (
    <Link
      href={"/catalogo/" + item.slug + query}
      className="group rounded-2xl hover:no-underline"
    >
      <Card className="flex h-full flex-col p-3 shadow-none transition-colors duration-200 ease-in-out group-hover:border-(color:--product-hover-border) group-hover:bg-(color:--product-hover-bg) group-focus-visible:border-(color:--product-hover-border) group-focus-visible:bg-(color:--product-hover-bg)">
        <Cover item={item} />
        <div className="flex flex-1 flex-col gap-2 px-2 pb-2 pt-4">
          <p className="text-sm font-medium">
            <T>{kinds[item.kind]}</T> · <T>{languages[item.language]}</T> · {item.level}
          </p>
          <h3 className="text-xl font-extrabold">{item.title}</h3>
          <p className="mb-3 text-sm text-muted">{item.summary}</p>
          <div className="mt-auto flex flex-wrap items-center gap-3">
            <strong className="text-xl text-primary">{price(item)}</strong>
            <span className="text-sm">
              {item.access_days} <T>dias</T>
            </span>
            <ArrowUpRight aria-hidden className="ml-auto text-primary" />
          </div>
        </div>
      </Card>
    </Link>
  );
}
