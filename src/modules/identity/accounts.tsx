import Link from "next/link";
import { session } from "./session";
import { privileged, profile } from "./domain";
import { Email, Name } from "./ui";
import { invite, changeStatus } from "./actions";
export async function Accounts({ page }: { page: number }) {
  const { db, person } = await session("administrador");
  const current = Number.isSafeInteger(page) && page > 0 && page < 1000000 ? page : 1;
  const start = (current - 1) * 20;
  const { data, error } = await db
    .from("profiles")
    .select("id,full_name,role,active")
    .order("full_name")
    .order("id")
    .range(start, start + 20);
  if (error) throw new Error("Falha ao consultar contas");
  const users = profile.array().parse(data);
  return (
    <>
      <h2>Convidar para a equipe</h2>
      <form action={invite}>
        <Name />
        <Email />
        <label>
          Perfil
          <select name="perfil" required>
            {privileged.options.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <button>Enviar convite</button>
      </form>
      <h2>Contas</h2>
      <ul>
        {users.slice(0, 20).map((u) => (
          <li
            key={u.id}
            className="flex flex-wrap items-center justify-between gap-3 border-t py-4"
          >
            <div className="min-w-0 break-words">
              <strong>{u.full_name}</strong> · {u.role} · {u.active ? "Ativa" : "Inativa"}
              <small className="block break-all">{u.id}</small>
            </div>
            {person.id !== u.id && (
              <form action={changeStatus}>
                <input type="hidden" name="id" value={u.id} />
                <input type="hidden" name="ativo" value={String(!u.active)} />
                <button>{u.active ? "Desativar" : "Ativar"}</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {current > 1 && <Link href={"?pagina=" + (current - 1)}>Anterior</Link>}
      {users.length > 20 && <Link href={"?pagina=" + (current + 1)}>Próxima</Link>}
    </>
  );
}
