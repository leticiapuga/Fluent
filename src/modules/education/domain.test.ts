import { describe, it, expect } from "vitest";
import { commercial, money, embed, move, outline, complete } from "./domain";
import { validateFile } from "./files";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
describe("gestão", () => {
  it("mantém centavos exatos e rejeita preços e prazos inválidos", () => {
    expect(money.parse("12,05")).toBe(1205);
    for (const value of ["-2", "0", "1e3", "1.345", "0,00"])
      expect(money.safeParse(value).success).toBe(false);
    const product = {
      kind: "curso",
      title: "Teste",
      summary: "Texto",
      description: "Descrição",
      price_cents: "10",
      access_days: "365",
      slug: "novo-curso",
      level: "A1",
      language: "ingles",
      cover: "0",
    };
    expect(commercial.safeParse(product).success).toBe(true);
    for (const patch of [
      { title: " " },
      { slug: "a b" },
      { access_days: "30" },
      { access_days: "0" },
      { access_days: "2.5" },
    ])
      expect(commercial.safeParse({ ...product, ...patch }).success).toBe(false);
  });
  it("aceita somente provedores autorizados e gera URLs canônicas", () => {
    expect(embed("https://youtu.be/abcdefghijk?t=3")).toBe(
      "https://www.youtube-nocookie.com/embed/abcdefghijk",
    );
    expect(embed("https://vimeo.com/123")).toBe("https://player.vimeo.com/video/123");
    for (const url of [
      "https://youtube.com.example.com/watch?v=abcdefghijk",
      "http://vimeo.com/123",
      "javascript:alert(1)",
      "https://vimeo.com@invalid.test/123",
    ])
      expect(embed(url)).toBeNull();
  });
  it("reordena sem destruir identificadores, impede duplicidade e submissão vazia", () => {
    const list = [
      { id: crypto.randomUUID(), title: "Um", lessons: [] },
      { id: crypto.randomUUID(), title: "Dois", lessons: [] },
    ];
    expect(move(list, 0, 1)).toEqual([list[1], list[0]]);
    expect(move(list, 0, -1)).toEqual(list);
    expect(outline.safeParse([list[0], list[0]]).success).toBe(false);
    expect(complete(list)).toBe(false);
  });
  it("valida conteúdo e limites, recodifica a capa e aceita PDF legível", async () => {
    const fake = new File(["%PDF-1.4"], "falso.pdf", { type: "application/pdf" });
    await expect(validateFile(fake, "book")).rejects.toThrow();
    await expect(
      validateFile(
        new File([new Uint8Array(3145729)], "teste.pdf", { type: "application/pdf" }),
        "lesson",
      ),
    ).rejects.toThrow();
    await expect(
      validateFile(new File(["texto"], "foto.png", { type: "image/png" }), "cover"),
    ).rejects.toThrow();
    const pdf = await PDFDocument.create();
    pdf.addPage();
    const bytes = Uint8Array.from(await pdf.save());
    expect(
      await validateFile(
        new File([bytes], "leitura.pdf", { type: "application/pdf" }),
        "book",
      ),
    ).toHaveLength(bytes.length);
    const png = await sharp({
      create: { width: 32, height: 32, channels: 3, background: "green" },
    })
      .png()
      .toBuffer();
    const cover = await validateFile(
      new File([Uint8Array.from(png)], "foto.png", { type: "image/png" }),
      "cover",
    );
    expect((await sharp(cover).metadata()).format).toBe("webp");
  });
});
