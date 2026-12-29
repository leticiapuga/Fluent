import { it, expect } from "vitest";
import { sandbox } from "../education-fixtures";
it.skipIf(process.env.FLUENT_LOCAL_TESTS !== "1")(
  "separa gestão comercial, autoria e aprovação e preserva a última versão aprovada",
  async () => {
    const { user, db, guest, prefix, cleanup } = sandbox();
    try {
      const { client: admin, id: reviewer } = await user("administrador");
      const { client: teacher, id: author } = await user("professor");
      const { client: other } = await user("professor");
      const product = {
        title: "Teste de fluxo",
        kind: "curso",
        summary: "Resumo",
        description: "Descrição",
        language: "ingles",
        level: "A2",
        cover: 3,
        slug: prefix,
        price_cents: 1000,
        access_days: 365,
      };
      const { data, error } = await admin
        .from("products")
        .insert(product)
        .select()
        .single();
      expect(error).toBeNull();
      const id = data!.id;
      expect(data!.published).toBe(false);
      const { data: ebook } = await admin
        .from("products")
        .insert({ ...product, access_days: 45, kind: "ebook", slug: prefix + "-ebook" })
        .select()
        .single()
        .throwOnError();
      expect(
        (await admin.from("products").update({ published: true }).eq("id", ebook.id))
          .error?.code,
      ).toBe("23514");
      expect((await admin.from("products").insert(product)).error?.code).toBe("23505");
      for (const patch of [{ price_cents: 0 }, { access_days: -1 }, { access_days: 30 }])
        expect(
          (await admin.from("products").update(patch).eq("id", id)).error?.code,
        ).toBe("23514");
      const publicView = async () =>
        (await guest().from("products").select("id").eq("id", id).throwOnError()).data;
      expect(await publicView()).toEqual([]);
      await admin
        .from("course_teachers")
        .insert({ course_id: id, teacher_id: author })
        .throwOnError();
      const content = [
        {
          id: crypto.randomUUID(),
          title: "Introdução",
          lessons: [
            {
              id: crypto.randomUUID(),
              title: "Aula teste",
              video: "",
              text: "Versão inicial",
              required: true,
              description: "",
              files: [],
            },
          ],
        },
      ];
      const edit = {
        target: id,
        expected: null as string | null,
        content,
        submit_review: false,
      };
      expect((await other.rpc("edit_course", edit)).error?.code).toBe("42501");
      expect(
        (await teacher.rpc("edit_course", { ...edit, content: [] })).error,
      ).toBeTruthy();
      await teacher.rpc("edit_course", edit).throwOnError();
      const latest = async () =>
        (
          await teacher
            .from("course_versions")
            .select()
            .eq("course_id", id)
            .order("version", { ascending: false })
            .limit(1)
            .single()
            .throwOnError()
        ).data;
      expect((await latest()).state).toBe("rascunho");
      expect(
        (await other.from("course_versions").select().eq("course_id", id)).data,
      ).toEqual([]);
      expect((await teacher.rpc("edit_course", edit)).error?.code).toBe("40001");
      for (const patch of [{ price_cents: 1 }, { published: true }])
        expect(
          (await teacher.from("products").update(patch).eq("id", id).select()).data,
        ).toEqual([]);
      expect(
        (
          await teacher
            .from("course_versions")
            .update({ state: "aprovado" })
            .eq("course_id", id)
        ).error?.code,
      ).toBe("42501");
      edit.expected = (await latest()).revision;
      edit.submit_review = true;
      await teacher.rpc("edit_course", edit).throwOnError();
      const review = {
        target: id,
        expected: (await latest()).revision,
        approve: true,
        justification: "",
      };
      expect((await teacher.rpc("review_course", review)).error?.code).toBe("42501");
      expect(
        (await teacher.rpc("edit_course", { ...edit, expected: review.expected })).error
          ?.code,
      ).toBe("40001");
      await admin.rpc("review_course", review).throwOnError();
      expect(await latest()).toMatchObject({
        state: "aprovado",
        reviewed_by: reviewer,
        version: 1,
      });
      expect(await publicView()).toEqual([]);
      await admin
        .from("products")
        .update({ published: true })
        .eq("id", id)
        .throwOnError();
      expect(await publicView()).toEqual([{ id }]);
      edit.expected = (await latest()).revision;
      content[0].lessons[0].text = "Texto novo";
      await teacher.rpc("edit_course", edit).throwOnError();
      review.expected = (await latest()).revision;
      review.approve = false;
      expect((await admin.rpc("review_course", review)).error).toBeTruthy();
      review.justification = "Revise a aula";
      await admin.rpc("review_course", review).throwOnError();
      expect(await latest()).toMatchObject({
        version: 2,
        state: "rejeitado",
        reason: review.justification,
      });
      const { data: original } = await admin
        .from("course_versions")
        .select("modules")
        .eq("course_id", id)
        .eq("state", "aprovado")
        .single();
      expect(original!.modules[0].lessons[0].text).toBe("Versão inicial");
      expect(await publicView()).toEqual([{ id }]);
      await admin
        .from("products")
        .update({ published: false })
        .eq("id", id)
        .throwOnError();
      expect(await publicView()).toEqual([]);
      expect((await admin.from("products").delete().eq("id", id)).error?.code).toBe(
        "42501",
      );
      await db.from("profiles").update({ active: false }).eq("id", author).throwOnError();
      expect((await teacher.rpc("edit_course", edit)).error?.code).toBe("42501");
      await admin.from("course_teachers").delete().eq("course_id", id).throwOnError();
      await db.from("profiles").update({ active: true }).eq("id", author).throwOnError();
      expect((await teacher.rpc("edit_course", edit)).error?.code).toBe("42501");
    } finally {
      await cleanup();
    }
  },
  30000,
);
