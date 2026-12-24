import { sandbox } from "./education-fixtures";
export function commerceSandbox() {
  const local = sandbox();
  const buyers: string[] = [];
  return {
    ...local,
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
