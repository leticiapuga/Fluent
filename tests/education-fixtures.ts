import { createClient } from "@supabase/supabase-js";
export function sandbox() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  if (url !== "http://127.0.0.1:54321" || process.env.FLUENT_LOCAL_TESTS !== "1")
    throw Error("Use o ambiente local");
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const db = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
  const guest = () =>
    createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
  const ids: string[] = [];
  const prefix = "test-" + crypto.randomUUID();
  async function user(role: string) {
    const email = crypto.randomUUID() + "@example.com",
      password = "Aa1!" + crypto.randomUUID();
    const result = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Teste " + role },
    });
    if (result.error) throw result.error;
    const id = result.data.user.id;
    ids.push(id);
    await db.from("profiles").update({ role }).eq("id", id).throwOnError();
    const client = guest();
    const auth = await client.auth.signInWithPassword({ email, password });
    if (auth.error) throw auth.error;
    return { client, id, email, password };
  }
  async function cleanup() {
    const { data } = await db
      .from("products")
      .select("id")
      .like("slug", prefix + "%")
      .throwOnError();
    for (const { id } of data) {
      for (const folder of ["cover", "lesson", "book"]) {
        const dir = id + "/" + folder;
        const storage = db.storage.from("fluent-files");
        const { data: files } = await storage.list(dir);
        if (files?.length) await storage.remove(files.map((f) => dir + "/" + f.name));
      }
      await db.from("course_versions").delete().eq("course_id", id).throwOnError();
      await db.from("course_teachers").delete().eq("course_id", id).throwOnError();
      await db.from("ebook_files").delete().eq("product_id", id).throwOnError();
      await db.from("products").delete().eq("id", id).throwOnError();
    }
    for (const id of ids) await db.auth.admin.deleteUser(id);
  }
  return { user, db, guest, prefix, cleanup };
}
