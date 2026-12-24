# Fluent

Fundação da escola de idiomas demonstrativa. Node.js 22.14+ da linha 22 e npm. No PowerShell com scripts bloqueados use npm.cmd e npx.cmd.

```sh
npm ci
npm run dev
```

Abra http://localhost:3000 e confira o título Fluent. A página provisória funciona sem serviços externos.

## Supabase

Quando utilizar os clientes, copie .env.example para .env.local. Preencha NEXT_PUBLIC_SUPABASE_URL com a URL do projeto e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY com a chave pública sb_publishable_ do painel do Supabase. Reinicie o servidor. Na Vercel, configure as mesmas variáveis antes do build. Nunca use uma chave secreta ou service_role.

Consulte [migrações](supabase/migrations/README.md) e [módulos](src/modules/README.md). Clientes separados em src/lib/supabase. Use o cliente de servidor por requisição. Operações com escrita de cookies exigem Route Handler ou Server Action. Validação executada ao criar o cliente.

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
