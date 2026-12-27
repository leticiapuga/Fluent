import { z } from "zod";
export const roles = ["aluno", "professor", "atendente", "administrador"] as const;
export const role = z.enum(roles);
export const privileged = role.exclude(["aluno"]);
export const profile = z.object({
  id: z.uuid(),
  full_name: z.string(),
  role,
  active: z.boolean(),
});
export type Profile = z.infer<typeof profile>;
export const fullName = z
  .string()
  .trim()
  .overwrite((value) => value.replace(/\s+/g, " "))
  .min(3)
  .max(120)
  .regex(/^\S+ .+$/);
export const email = z.string().trim().max(254).pipe(z.email());
export const passwordRules = [
  { label: "Pelo menos 8 caracteres", test: (s: string) => Array.from(s).length >= 8 },
  { label: "Uma letra maiúscula (A–Z)", test: (s: string) => /[A-Z]/.test(s) },
  { label: "Uma letra minúscula (a–z)", test: (s: string) => /[a-z]/.test(s) },
  { label: "Um número (0–9)", test: (s: string) => /[0-9]/.test(s) },
  { label: "Um símbolo, como !, @ ou #", test: (s: string) => /[!-/:-@\[-`{-~]/.test(s) },
  {
    label: "A senha é longa demais. Use menos caracteres.",
    showOnErrorOnly: true,
    test: (s: string) => new TextEncoder().encode(s).length <= 72,
  },
];
const password = z
  .string()
  .max(72)
  .refine((s) => passwordRules.every((rule) => rule.test(s)));
export const passwords = z
  .object({ senha: password, confirmacao: z.string().max(72) })
  .refine((v) => v.senha === v.confirmacao);
export const registration = z
  .object({ nome: fullName, email, ...passwords.shape })
  .strict()
  .refine((v) => v.senha === v.confirmacao);
export const login = z.object({ email, senha: z.string().min(1).max(256) });
export const invitation = z.object({ nome: fullName, email, perfil: privileged });
export const statusChange = z.object({ id: z.uuid(), ativo: z.enum(["true", "false"]) });
export function allowed(user: Profile | null, required?: Profile["role"]) {
  return !!user?.active && (!required || user.role === required);
}
