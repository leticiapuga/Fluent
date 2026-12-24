# Fluent

Fundação da escola de idiomas demonstrativa. Node.js 22.14+ da linha 22 e npm. No PowerShell com scripts bloqueados use npm.cmd e npx.cmd.

```sh
npm ci
npm run dev
```

Abra http://localhost:3000 e confira o título Fluent. A página provisória funciona sem serviços externos.

## Supabase

Com Docker Desktop ativo, execute `npx supabase start` na raiz. A primeira inicialização aplica as migrações. Em instalações locais existentes execute `npx supabase migration up --local`. Use `npx supabase status` para obter as configurações locais. Não compartilhe a saída.

Copie .env.example para .env.local apenas se o arquivo ainda não existir. Preencha NEXT_PUBLIC_SUPABASE_URL com a URL da API, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY com a chave pública sb_publishable_ e SUPABASE_SECRET_KEY com a chave sb_secret_ somente no servidor para convites. Reinicie o Next. Nunca publique .env.local.

## Autenticação

1. Cadastre nome e sobrenome, e-mail e senha em /cadastro. Use pelo menos 8 caracteres e até 72 bytes. Configure o provedor com mínimo 8. A confirmação segue a configuração do Supabase. Localmente, abra http://127.0.0.1:54324 e confirme o link da mensagem. Com confirmação desligada o cadastro novo abre a área diretamente.
2. Verifique /perfil, edite o nome, saia e use /recuperar. Os links levam a uma tela intermediária que exige confirmação antes de consumir o token.
3. Para o primeiro administrador, confira o e-mail e UUID em Authentication > Users ou consulte `select id,email,email_confirmed_at from auth.users;` em sessão SQL administrativa. Use apenas uma conta controlada por você com e-mail confirmado. No conteúdo de [bootstrap.sql](supabase/bootstrap.sql), substitua NULL pelo UUID entre aspas simples e execute no editor SQL do projeto. Localmente, use uma cópia temporária fora do repositório e envie o conteúdo com `Get-Content -Raw -Encoding UTF8 CAMINHO_DA_COPIA | docker exec -i supabase_db_fluent psql -U postgres -v ON_ERROR_STOP=1`. O script recusa uma segunda inicialização. Abra /area novamente.
4. Convide contas novas na área administrativa. Abra cada convite em janela privada e defina a senha. Teste desativação mantendo a segunda sessão aberta e recarregando /perfil. A sessão pode continuar existindo no Auth, mas RLS e servidor bloqueiam o acesso ao Fluent enquanto a conta estiver inativa. Um convite com falha na promoção requer conferência administrativa pelo UUID. Não promova pelo nome.
5. Para executar tudo localmente, encerre o Next, instale o Chromium conforme abaixo e rode `npm run test:local`. Os testes usam apenas a API local 54321, Mailpit 54324 e dados fictícios temporários. O CI básico omite as suítes que dependem desses serviços.

Para publicação, use um projeto Supabase novo, aplique as migrações e configure as três variáveis com valores desse projeto na Vercel antes do build. Defina Site URL como a origem HTTPS da aplicação, sem barra final. Copie os três modelos de supabase/templates para confirmação de cadastro, recuperação e convite no Auth. Verifique limites e entrega de e-mail antes de abrir o cadastro. Não use o Mailpit ou chaves locais em produção.

Consulte [migrações](supabase/migrations/README.md) e [módulos](src/modules/README.md). Clientes separados em src/lib/supabase. Use o cliente de servidor por requisição. O proxy renova cookies. Valide a sessão e a conta no servidor a cada operação.

Para erros inesperados, use logError com nome de operação fixo, sem dados da requisição. Exiba mensagens genéricas ao usuário.

## Verificação

Encerre o servidor de desenvolvimento antes do build. O Playwright inicia o servidor de produção na porta 3101.

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium --only-shell
npm run test:e2e
```

Use npm run format para aplicar a formatação.
