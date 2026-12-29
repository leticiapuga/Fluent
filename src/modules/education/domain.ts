import { z } from "zod";
import { product } from "../catalog/domain";
export const title = z.string().trim().min(1).max(120);
export const money = z
  .string()
  .trim()
  .regex(/^\d{1,8}([.,]\d{1,2})?$/)
  .transform((value) => {
    const [real, fraction = ""] = value.split(/[.,]/);
    return Number(real) * 100 + Number(fraction.padEnd(2, "0"));
  })
  .pipe(z.int().positive().max(2147483647));
export const commercial = product
  .pick({ language: true, kind: true, level: true })
  .extend({
    title: z.string().trim().min(1).max(150),
    slug: z
      .string()
      .trim()
      .max(160)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    summary: z.string().trim().min(1).max(250),
    description: z.string().trim().min(1).max(12000),
    cover: z.coerce.number().int().min(0).max(11),
    price_cents: money,
    access_days: z.coerce.number().int().positive().max(2147483647),
  })
  .refine((p) => p.kind !== "curso" || p.access_days === 365, { path: ["access_days"] });
export const staffProduct = product.extend({ published: z.boolean() });
export type StaffProduct = z.infer<typeof staffProduct>;
export const states = {
  rascunho: "Rascunho",
  aguardando: "Aguardando aprovação",
  aprovado: "Aprovado",
  rejeitado: "Rejeitado",
};
export function embed(input: string) {
  if (!input.trim()) return "";
  try {
    const url = new URL(input.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port)
      return null;
    const { hostname: host, pathname: path } = url;
    const youtube = [
      "www.youtube.com",
      "youtube.com",
      "m.youtube.com",
      "www.youtube-nocookie.com",
    ].includes(host);
    const id =
      host === "youtu.be"
        ? path.slice(1)
        : youtube
          ? path === "/watch"
            ? url.searchParams.get("v")
            : path.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]
          : null;
    if (id && /^[\w-]{11}$/.test(id))
      return "https://www.youtube-nocookie.com/embed/" + id;
    const vimeo =
      ["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host) &&
      path.match(/^\/(?:video\/)?(\d{1,12})\/?$/);
    if (vimeo) return "https://player.vimeo.com/video/" + vimeo[1];
  } catch {
    return null;
  }
  return null;
}
const lesson = z
  .object({
    id: z.uuid(),
    title,
    description: z.string().trim().max(500),
    text: z.string().trim().max(20000),
    required: z.boolean(),
    video: z.string().max(500).transform(embed).pipe(z.string()),
    files: z.array(z.uuid()).max(10),
  })
  .strict();
export const outline = z
  .array(z.object({ id: z.uuid(), title, lessons: z.array(lesson).max(100) }).strict())
  .min(1)
  .max(50)
  .refine((modules) => {
    const ids = modules.flatMap((m) => [m.id, ...m.lessons.map((l) => l.id)]);
    return new Set(ids).size === ids.length;
  });
export type Outline = z.infer<typeof outline>;
export type Lesson = Outline[number]["lessons"][number];
export const version = z.object({
  version: z.number(),
  revision: z.uuid(),
  state: z.enum(["rascunho", "aguardando", "aprovado", "rejeitado"]),
  modules: outline,
  reason: z.string().nullable(),
  submitted_at: z.string().nullable(),
  reviewed_at: z.string().nullable(),
  reviewed_by: z.uuid().nullable(),
  author_id: z.uuid(),
});
export type Version = z.infer<typeof version>;
export function move<T>(items: T[], index: number, step: number) {
  const to = index + step;
  if (to < 0 || to >= items.length || index < 0 || index >= items.length) return items;
  const next = items.slice();
  next.splice(to, 0, ...next.splice(index, 1));
  return next;
}
export function complete(modules: Outline) {
  return (
    modules.length > 0 &&
    modules.every(
      (m) =>
        m.lessons.length &&
        m.lessons.every((l) => l.text.trim() || l.video || l.files.length),
    )
  );
}
