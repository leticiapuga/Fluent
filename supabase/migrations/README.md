# Migrações

Com a CLI do Supabase e Docker disponíveis, execute na raiz:

1. `supabase start` para iniciar o ambiente local.
2. `supabase migration new nome_da_mudanca` para gerar SQL com data e hora.
3. Escreva a migração, incluindo políticas RLS para tabelas expostas.
4. Execute `supabase migration up --local` e confira com `supabase migration list --local`.

Versione o SQL. Preserve migrações já aplicadas. A migração inicial pressupõe uma base nova, sem usuários preexistentes.
