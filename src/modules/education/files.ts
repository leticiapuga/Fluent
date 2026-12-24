import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
export type Asset = "cover" | "book" | "lesson";
export function assetPath(product: string, kind: Asset, id: string) {
  return product + "/" + kind + "/" + id + (kind === "cover" ? ".webp" : ".pdf");
}
export async function validateFile(file: File, kind: Asset) {
  if (!file.size || file.size > (kind === "cover" ? 2 : 3) * 1024 * 1024)
    throw Error("Tamanho inválido");
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = file.name.toLowerCase().split(".").pop();
  if (kind === "cover") {
    const image = sharp(bytes, { limitInputPixels: 16000000, failOn: "warning" });
    const { format, pages } = await image.metadata();
    if (
      !["jpeg", "png", "webp"].includes(format) ||
      file.type !== "image/" + format ||
      format !== (ext === "jpg" ? "jpeg" : ext) ||
      Number(pages) > 1
    )
      throw Error("Imagem inválida");
    return image
      .rotate()
      .resize(1400, 800, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  }
  if (
    ext !== "pdf" ||
    file.type !== "application/pdf" ||
    bytes.subarray(0, 5).toString() !== "%PDF-" ||
    !bytes.subarray(-1024).toString("latin1").trimEnd().endsWith("%%EOF")
  )
    throw Error("PDF inválido");
  const doc = await PDFDocument.load(bytes, {
    throwOnInvalidObject: true,
    updateMetadata: false,
  });
  if (!doc.getPageCount()) throw Error("PDF vazio");
  return bytes;
}
