# Desenvolvimento local

Siga a [instalação inicial](../README.md). No PowerShell com scripts bloqueados, use `npm.cmd` e `npx.cmd`. Reinicie o Next.js após mudar o ambiente. Nunca compartilhe a saída de `npx supabase status` nem versione o arquivo `.env.local`.

## Banco e arquitetura

O Fluent é um monólito modular. As rotas em [src/app](../src/app) usam os módulos de negócio em [src/modules](../src/modules). Mantenha as regras de domínio independentes de React, Next.js e Supabase.

A primeira execução de `npx supabase start` aplica as [migrações](../supabase/migrations) e o [catálogo de demonstração](../supabase/seed.sql). Para uma base existente, execute `npx supabase migration up --local`. Para novas mudanças, use `npx supabase migration new nome_da_mudanca`, defina RLS nas tabelas expostas e confira com `npx supabase migration list --local`. Preserve as migrações aplicadas e os volumes locais.

## Contas e permissões

1. Crie uma conta de aluno e outra para administração em [Cadastro](http://localhost:3000/cadastro). Confirme ambas no [Mailpit](http://localhost:54324).
2. Identifique a conta administrativa pelo e-mail e UUID. Consulte os dados apenas no terminal local.

```sh
docker exec supabase_db_fluent psql -U postgres -c "select id,email,email_confirmed_at from auth.users;"
```

3. Para o primeiro administrador, faça uma cópia de [bootstrap.sql](../supabase/bootstrap.sql) fora do repositório. Substitua `NULL` na declaração de `first_admin` pelo UUID da conta confirmada entre aspas simples. Execute a cópia no PowerShell, ajustando o caminho.

```powershell
Get-Content -Raw -Encoding UTF8 CAMINHO_DA_COPIA | docker exec -i supabase_db_fluent psql -U postgres -v ON_ERROR_STOP=1
```

4. Abra [Minha área](http://localhost:3000/area) e convide professores, atendentes ou outros administradores. Abra o convite do Mailpit em uma janela privada para definir a senha sem encerrar a sessão administrativa.

## Fluxos para testar

- **Conteúdo** — Na [gestão](http://localhost:3000/area/gestao), vincule um professor ao curso. O professor cria módulos e aulas e envia a versão para aprovação. A versão aprovada anterior continua vigente até a aprovação da próxima. A publicação comercial é independente.
- **Arquivos** — Capas aceitam JPEG, PNG e WebP de até 2 MB e 16 milhões de pixels. PDFs aceitam até 3 MB, com até dez materiais por aula. Anexe um PDF antes de publicar um novo e-book. Alguns produtos de demonstração têm apenas a ficha de catálogo.
- **Compras** — Siga o [guia do Stripe Sandbox](stripe-sandbox.md). Na [biblioteca](http://localhost:3000/area/aluno), conclua uma aula e retome a seguinte. A renovação preserva o progresso e acrescenta dias ao prazo ativo. Após o vencimento, a vigência recomeça na confirmação do pagamento.
- **Atendimento** — Na [central](http://localhost:3000/area/atendimento), o administrador define categorias e disponibilidade. A fila prioriza o vencimento e escolhe o atendente elegível com menor carga ativa. Pagamentos e acesso têm 4 horas, problemas técnicos e conteúdo têm 24 horas e outros têm 48 horas. O prazo corre desde a abertura, inclusive enquanto se aguarda o aluno. Após a resolução, o aluno pode avaliar uma vez.

## Verificações

Com o Supabase local ativo, encerre o servidor de desenvolvimento e execute os comandos abaixo. A suíte local inclui Vitest, build e Playwright na porta 3101. Usa contas temporárias e simula pagamentos sem precisar de chaves do Stripe.

```sh
npm run format:check
npm run lint
npm run typecheck
npx playwright install chromium --only-shell
npm run test:local
```

Para verificar isolamento e distribuição de chamados, rode o teste transacional no PowerShell local. Os dados são revertidos ao terminar.

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
Get-Content -Raw -Encoding utf8 tests/integration/support.sql | docker exec -i supabase_db_fluent psql -U postgres -v ON_ERROR_STOP=1
```

## Ambiente hospedado

Configure o Supabase com as migrações, [modelos de e-mail](../supabase/templates), URLs de redirecionamento e senha mínima de oito caracteres com maiúscula, minúscula, número e símbolo. Use as chaves desse projeto na Vercel e mantenha `SUPABASE_SECRET_KEY` somente no servidor.
