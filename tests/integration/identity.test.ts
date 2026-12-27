import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";

it.skipIf(process.env.FLUENT_LOCAL_TESTS !== "1")(
  "valida Auth, RLS e administração em um Supabase local",
  async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    expect(url).toBe("http://127.0.0.1:54321");
    const options = { auth: { autoRefreshToken: false, persistSession: false } };
    const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
    const client = () =>
      createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
    const password = "Aa1!" + crypto.randomUUID();
    const ids: string[] = [];
    async function fixture(name: string) {
      const email = crypto.randomUUID() + "@example.com";
      const { data, error } = await service.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name, role: "administrador", active: true },
      });
      expect(error).toBeNull();
      const id = data.user!.id;
      ids.push(id);
      return { id, email };
    }
    try {
      const a = await fixture("Ana Teste"),
        b = await fixture("Bia Teste");
      const user = client(),
        admin = client();
      expect(
        (
          await user.auth.signInWithPassword({
            email: a.email,
            password: crypto.randomUUID(),
          })
        ).error,
      ).toBeTruthy();
      const duplicate = await service.auth.admin.createUser({
        email: a.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: "Outro Nome" },
      });
      expect(duplicate.error?.code).toBe("email_exists");
      const login = await user.auth.signInWithPassword({ email: a.email, password });
      expect(login.error).toBeNull();
      expect((await user.from("profiles").select("id,role")).data).toEqual([
        { id: a.id, role: "aluno" },
      ]);
      expect((await client().from("profiles").select()).error).toBeTruthy();
      expect(
        (await user.from("profiles").update({ role: "administrador" }).eq("id", a.id))
          .error,
      ).toBeTruthy();
      expect(
        (
          await user
            .from("profiles")
            .update({ full_name: "Outro Nome" })
            .eq("id", b.id)
            .select()
        ).data,
      ).toEqual([]);
      expect(
        (await user.rpc("manage_account", { target: b.id, enabled: false })).error,
      ).toBeTruthy();
      expect(
        (
          await user
            .from("profiles")
            .update({ full_name: "Ana Editada" })
            .eq("id", a.id)
            .select("full_name")
        ).data,
      ).toEqual([{ full_name: "Ana Editada" }]);
      expect(
        (await service.from("profiles").update({ role: "administrador" }).eq("id", b.id))
          .error,
      ).toBeNull();
      expect(
        (await admin.auth.signInWithPassword({ email: b.email, password })).error,
      ).toBeNull();
      expect(
        (await admin.rpc("manage_account", { target: b.id, enabled: false })).error,
      ).toBeTruthy();
      expect(
        (await admin.rpc("manage_account", { target: a.id, enabled: false })).error,
      ).toBeNull();
      expect((await user.from("profiles").select()).data).toEqual([]);
      expect(
        (await user.from("profiles").update({ active: true }).eq("id", a.id)).error,
      ).toBeTruthy();
      expect(
        (await admin.rpc("manage_account", { target: a.id, enabled: true })).error,
      ).toBeNull();
      expect((await user.from("profiles").select("id")).data).toEqual([{ id: a.id }]);
      const old = login.data.session!;
      expect((await user.auth.signOut()).error).toBeNull();
      const clock = vi.spyOn(Date, "now").mockReturnValue((old.expires_at! + 300) * 1000);
      try {
        const expired = await client().auth.setSession({
          access_token: old.access_token,
          refresh_token: old.refresh_token,
        });
        expect(expired.error).toBeTruthy();
        expect(expired.data.session).toBeNull();
      } finally {
        clock.mockRestore();
      }
    } finally {
      for (const id of ids) await service.auth.admin.deleteUser(id);
    }
  },
  30000,
);
