import { expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
it.skipIf(process.env.FLUENT_LOCAL_TESTS !== "1")(
  "RLS oculta rascunhos até em consulta direta e limita leitura pública",
  async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    expect(url).toBe("http://127.0.0.1:54321");
    const db = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    const service = createClient(url, process.env.SUPABASE_SECRET_KEY!);
    const slug = "literatura-inglesa";
    expect(
      (await service.from("products").select("published").eq("slug", slug).single()).data,
    ).toEqual({ published: false });
    expect((await db.from("products").select().eq("slug", slug)).data).toEqual([]);
    expect(
      (await db.from("products").update({ title: "proibido" }).eq("slug", "sem-registro"))
        .error?.code,
    ).toBe("42501");
    const search = async (term: string, sorting = "relevancia") => {
      const { data, error } = await db.rpc("search_products", {
        term,
        languages: [],
        kinds: [],
        levels: [],
        sorting,
      });
      expect(error).toBeNull();
      return data as { slug: string; price_cents: number; published: boolean }[];
    };
    expect(await search("literatura inglesa")).toEqual([]);
    expect(await search("%")).toEqual([]);
    expect((await search("INGLES DO ZERO"))[0].slug).toBe("ingles-do-zero");
    expect((await search("bagagem perdida"))[0].slug).toBe("ingles-para-viagens");
    for (const sort of ["maior", "menor"]) {
      const items = await search("", sort);
      expect(items.every((p) => p.published)).toBe(true);
      const prices = items.map((p) => p.price_cents);
      expect(prices).toEqual(
        [...prices].sort((a, b) => (sort === "menor" ? a - b : b - a)),
      );
    }
  },
);
