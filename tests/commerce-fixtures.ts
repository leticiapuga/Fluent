import { sandbox } from "./education-fixtures";
export function commerceSandbox() {
  const local = sandbox();
  const buyers: string[] = [];
  return {
    ...local,
    async lessons(course_id: string, file?: string) {
      const actor = crypto.randomUUID();
      const modules = ["Saudações", "Despedidas"].map((title, index) => ({
        id: crypto.randomUUID(),
        title,
        lessons: [
          {
            id: crypto.randomUUID(),
            title: "Prática de " + title,
            text: "Texto de " + title,
            description: "Exercício",
            required: true,
            files: file && !index ? [file] : [],
            video: "",
          },
        ],
      }));
      await local.db
        .from("course_versions")
        .insert({
          course_id,
          author_id: actor,
          reviewed_by: actor,
          reviewed_at: new Date(),
          version: 1,
          state: "aprovado",
          modules,
        })
        .throwOnError();
      return modules.map((m) => m.lessons[0].id);
    },
    async student() {
      const user = await local.user("aluno");
      buyers.push(user.id);
      return user;
    },
    async cleanup() {
      for (const buyer of buyers) {
        await local.db
          .from("product_access")
          .delete()
          .eq("student_id", buyer)
          .throwOnError();
        await local.db.from("orders").delete().eq("student_id", buyer).throwOnError();
        await local.db.from("cart_items").delete().eq("student_id", buyer).throwOnError();
      }
      await local.cleanup();
    },
  };
}
