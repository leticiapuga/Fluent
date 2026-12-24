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
    <Link href={"/catalogo/" + item.slug + query} className="group rounded-2xl">
      <Card className="flex h-full flex-col p-3 shadow-none transition-colors group-hover:border-primary">
        <Cover item={item} />
        <div className="flex flex-1 flex-col gap-2 px-2 pb-2 pt-4">
          <p className="text-sm font-medium">
            {kinds[item.kind]} · {languages[item.language]} · {item.level}
          </p>
          <h3 className="text-xl font-extrabold">{item.title}</h3>
          <p className="mb-3 text-sm text-muted">{item.summary}</p>
          <div className="mt-auto flex flex-wrap items-center gap-3">
            <strong className="text-xl text-primary">{price(item)}</strong>
            <span className="text-sm">{item.access_days} dias</span>
            <ArrowUpRight aria-hidden className="ml-auto text-primary" />
          </div>
        </div>
      </Card>
    </Link>
  );
}
