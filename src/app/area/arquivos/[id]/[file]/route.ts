import { z } from "zod";
import { access } from "@/modules/education/access";
import { download } from "@/modules/education/storage";
import { notFound } from "next/navigation";
import { session } from "@/modules/identity/session";
import { entitlement } from "@/modules/commerce/entitlement";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string; file: string }> },
) {
  const { id, file } = await params;
  if (!z.uuid().safeParse(file).success) notFound();
  const viewer = await session();
  if (viewer.person.role === "aluno") {
    const content = await entitlement(viewer.db, id);
    if (content?.file === file && content.kind === "ebook")
      return download(id, "book", file, content.expires_at);
    if (
      content?.kind === "curso" &&
      content.modules?.some((m) => m.lessons.some((l) => l.files.includes(file)))
    )
      return download(id, "lesson", file, content.expires_at);
    notFound();
  }
  const { db, item } = await access(id);
  if (item.kind === "ebook") {
    const { data } = await db
      .from("ebook_files")
      .select("file_id")
      .eq("product_id", id)
      .eq("file_id", file)
      .maybeSingle();
    if (!data) notFound();
    return download(id, "book", file);
  }
  const { data } = await db
    .from("course_versions")
    .select("version")
    .eq("course_id", id)
    .contains("modules", JSON.stringify([{ lessons: [{ files: [file] }] }]))
    .limit(1);
  if (!data?.length) notFound();
  return download(id, "lesson", file);
}
