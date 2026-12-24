# Fluent

Fluent é um projeto de portfólio para uma escola fictícia de inglês e espanhol. As três primeiras etapas cobrem a fundação técnica, o controle de acesso e a vitrine pública. Os produtos são demonstrativos e não há processamento de pagamentos.

## Funcionalidades disponíveis

- Página institucional com destaques, navegação responsiva e acesso por idioma.
- Catálogo com pesquisa sem distinção de acentos, filtros combináveis, ordenação por relevância ou preço e 12 itens por página.
- Detalhes com descrição, nível, formato, preço e duração do acesso. Rascunhos são protegidos por RLS.

- Cadastro de alunos, confirmação de e-mail configurável, login, logout e recuperação de senha.
- Renovação de sessão, edição do nome e redirecionamento para a área de aluno, professor, atendente ou administrador.
- Convites administrativos, ativação e desativação de contas e registro das operações.
- Autorização no servidor e políticas de segurança por linha (RLS) no PostgreSQL.

## Tecnologias e arquitetura

O Fluent usa um monólito modular com Next.js 16 (App Router), React 19, TypeScript estrito, Tailwind CSS 4 e shadcn/ui. O módulo de [identidade](src/modules/identity) usa Zod para validação e Supabase Auth com PostgreSQL para autenticação e persistência.

ESLint, Prettier, Vitest e Playwright fazem as verificações locais. O [workflow do GitHub Actions](.github/workflows/ci.yml) executa as verificações básicas em pushes e pull requests.

## Execução local

Use Node.js 22.14 ou superior na linha 22 e npm. Para autenticação local, instale também Docker Desktop e siga a seção Supabase. No PowerShell com scripts bloqueados use `npm.cmd` e `npx.cmd`.

```sh
npm ci
npm run dev
```

Abra http://localhost:3000. O catálogo e a autenticação precisam do Supabase configurado.

## Catálogo local

A primeira inicialização do Supabase aplica as migrações e o [seed](supabase/seed.sql). Para atualizar uma instalação da Etapa 02, execute os comandos abaixo na raiz com Docker ativo. O segundo comando é para PowerShell e lê o SQL em UTF-8 sem alterar os bytes.

```powershell
npx.cmd supabase migration up --local
node -e "require('child_process').execFileSync('docker',['exec','-i','supabase_db_fluent','psql','-U','postgres','-v','ON_ERROR_STOP=1'],{input:require('fs').readFileSync('supabase/seed.sql'),stdio:['pipe','inherit','inherit']})"
```

O seed cria 24 produtos, dos quais 22 estão publicados. Reexecutá-lo preserva edições de slugs existentes. Para testar, abra [/catalogo](http://localhost:3000/catalogo) e pesquise `ingles`. A relevância prioriza título exato, início do título, ocorrência no título e descrição, nessa ordem. Sem termo, prioriza destaques. Os desempates usam data de criação decrescente e slug. A coluna `cover` identifica uma das 12 ilustrações em `public/destinos.webp`, numeradas de 0 a 11 por linha.

As fontes Manrope e Inter são servidas localmente. A suíte `npm run test:local` verifica as jornadas no Chromium e inclui testes automatizados com axe. Esses testes usam os dados de demonstração originais.

## Supabase

Com Docker Desktop ativo, execute `npx supabase start` na raiz. A primeira inicialização aplica as migrações. Em instalações locais existentes execute `npx supabase migration up --local`. Use `npx supabase status` para obter as configurações locais. Não compartilhe a saída.

Copie [.env.example](.env.example) para `.env.local` apenas se o arquivo local ainda não existir. Preencha as variáveis com os valores da instância local e reinicie o Next.

| Variável                               | Uso                                                               |
| -------------------------------------- | ----------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL da API local                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública do projeto                                          |
| `SUPABASE_SECRET_KEY`                  | Chave secreta exclusiva do servidor para convites e testes locais |

Mantenha os valores reais fora do Git. O arquivo de exemplo deve continuar com os três valores vazios.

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

## Licença

O Fluent é distribuído sob a [licença MIT](LICENSE).
