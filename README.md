# Fluent

Fluent é um projeto de portfólio para uma escola fictícia de inglês e espanhol. O projeto inclui autenticação, vitrine, gestão de conteúdo, carrinho persistente, pedidos e pagamentos de teste via Stripe Sandbox. Consulte o [guia de configuração e validação](docs/stripe-sandbox.md).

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

| Variável                               | Uso                                                                 |
| -------------------------------------- | ------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL da API local                                                    |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública do projeto                                            |
| `SUPABASE_SECRET_KEY`                  | Chave exclusiva do servidor para convites, arquivos e testes locais |

Mantenha os valores reais fora do Git. O arquivo de exemplo deve continuar com os três valores vazios.

## Autenticação

1. Cadastre nome e sobrenome, e-mail e senha em /cadastro. Use pelo menos 8 caracteres e até 72 bytes. Exija maiúscula (A–Z), minúscula (a–z), número e símbolo. No Supabase hospedado configure o mínimo de 8 e os quatro grupos de caracteres em Authentication > Providers > Email. A confirmação segue a configuração do Supabase. Localmente, abra http://127.0.0.1:54324 e confirme o link da mensagem. Com confirmação desligada o cadastro novo abre a área diretamente.
2. Verifique /perfil, edite o nome, saia e use /recuperar. Os links levam a uma tela intermediária que exige confirmação antes de consumir o token.
3. Para o primeiro administrador, confira o e-mail e UUID em Authentication > Users ou consulte `select id,email,email_confirmed_at from auth.users;` em sessão SQL administrativa. Use apenas uma conta controlada por você com e-mail confirmado. No conteúdo de [bootstrap.sql](supabase/bootstrap.sql), substitua NULL pelo UUID entre aspas simples e execute no editor SQL do projeto. Localmente, use uma cópia temporária fora do repositório e envie o conteúdo com `Get-Content -Raw -Encoding UTF8 CAMINHO_DA_COPIA | docker exec -i supabase_db_fluent psql -U postgres -v ON_ERROR_STOP=1`. O script recusa uma segunda inicialização. Abra /area novamente.
4. Convide contas novas na área administrativa. Abra cada convite em janela privada e defina a senha. Teste desativação mantendo a segunda sessão aberta e recarregando /perfil. A sessão pode continuar existindo no Auth, mas RLS e servidor bloqueiam o acesso ao Fluent enquanto a conta estiver inativa. Um convite com falha na promoção requer conferência administrativa pelo UUID. Não promova pelo nome.
5. Para executar tudo localmente, encerre o Next, instale o Chromium conforme abaixo e rode `npm run test:local`. Os testes usam apenas a API local 54321, Mailpit 54324 e dados fictícios temporários. O CI básico omite as suítes que dependem desses serviços.

Para publicação, use um projeto Supabase novo, aplique as migrações e configure as três variáveis com valores desse projeto na Vercel antes do build. Defina Site URL como a origem HTTPS da aplicação, sem barra final. Copie os três modelos de supabase/templates para confirmação de cadastro, recuperação e convite no Auth. Verifique limites e entrega de e-mail antes de abrir o cadastro. Não use o Mailpit ou chaves locais em produção.

Consulte [migrações](supabase/migrations/README.md) e [módulos](src/modules/README.md). Clientes separados em src/lib/supabase. Use o cliente de servidor por requisição. O proxy renova cookies. Valide a sessão e a conta no servidor a cada operação.

Para erros inesperados, use logError com nome de operação fixo, sem dados da requisição. Exiba mensagens genéricas ao usuário.

## Central de atendimento

Aplique `npx supabase migration up --local` e entre na [Central de atendimento](http://localhost:3000/area/atendimento). Abra sessões separadas para cada perfil.

1. Como administrador, convide um atendente em Minha área. Depois da aceitação, abra **Equipe e disponibilidade** na central, selecione as categorias e marque o atendente como disponível. Contas novas começam fora da distribuição.
2. Como aluno, informe assunto, categoria e descrição. A prioridade depende da categoria. Pagamentos e acesso têm 4 horas, problemas técnicos e conteúdo têm 24 horas, outros têm 48 horas. O prazo é corrido desde a abertura. O banco usa instantes UTC e a interface mostra o horário de Brasília.
3. Como atendente, filtre seus chamados. Inicie o atendimento ou responda para passar a Em andamento. Aguardar aluno mantém o prazo e conta na carga. A resposta do aluno retoma o andamento. Para encerrar, registre a resolução. O aluno pode avaliar uma única vez, de 1 a 5, com comentário opcional.
4. Como administrador, consulte atrasados, histórico e fila. A abertura e a ativação de disponibilidade processam a fila por vencimento, considerando apenas contas ativas disponíveis com a categoria indicada. A menor carga ativa vence, com desempate pelo ID. Sem candidato, o chamado fica na fila. A pausa de um atendente mantém os chamados já atribuídos. A redistribuição volta ao estado aberto sem alterar o vencimento.

Além de `npm run test:local`, execute o teste transacional de isolamento e distribuição no PowerShell local. Ele reverte os dados ao terminar.

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
Get-Content -Raw -Encoding utf8 tests/integration/support.sql | docker exec -i supabase_db_fluent psql -U postgres -v ON_ERROR_STOP=1
```

## Área do aluno

Atualize a base local com `npx supabase migration up --local`. Em [Minha área](http://localhost:3000/area/aluno), o aluno encontra o histórico de pedidos e a biblioteca de cursos e e-books, com as datas no horário de Brasília.

1. Prepare um curso com duas aulas aprovadas e um e-book com PDF. Faça a compra conforme o [guia do Sandbox](docs/stripe-sandbox.md). Sem configurar o Stripe, use `npm run test:local` para testar com dados temporários que a suíte remove ao terminar.
2. Abra o curso e marque a primeira aula como concluída. Visite a segunda, volte à biblioteca e escolha Continuar curso. O progresso deve indicar 50% e a segunda aula deve abrir. O cálculo considera todas as aulas da edição aprovada vigente, inclusive opcionais. Versões novas preservam as conclusões dos IDs mantidos.
3. Abra o e-book e baixe o PDF. O servidor verifica a conta e o vínculo do arquivo a cada pedido e consome uma URL temporária válida por até um minuto, limitada pelo prazo restante.
4. Em Renovar acesso, confira preço e prazo atualizados no carrinho. A confirmação do pagamento soma o período ao prazo ativo ou inicia uma nova vigência para produtos expirados. Durante a expiração, o histórico e o progresso continuam disponíveis. Um produto fora da vitrine mantém o acesso contratado e não oferece renovação.

## Administração e área do professor

O Storage do Supabase precisa estar ativo. Se você iniciou o ambiente anterior sem Storage, execute `npx supabase stop` e depois `npx supabase start` na raiz, preservando os volumes. Aplique as migrações pendentes com `npx supabase migration up --local`. Elas criam o bucket privado `fluent-files` e as permissões. Nunca use reset para atualizar uma base com dados pessoais.

1. Crie e confirme uma segunda conta local para administração. Para conferir os UUIDs, execute `docker exec supabase_db_fluent psql -U postgres -c "select id,email,email_confirmed_at from auth.users;"`. Guarde o resultado em privado. Siga o procedimento do primeiro administrador descrito acima, sem alterar a conta de aluno.
2. Em /area/administrador, convide um professor. Abra o convite do Mailpit em outro perfil de navegador. Defina a senha.
3. Em [/area/gestao](http://localhost:3000/area/gestao), crie um curso, escolha o professor e vincule-o. O formato do produto é fixo. Preço e prazo permanecem editáveis. Publicar e despublicar alteram a vitrine. A aplicação não oferece exclusão definitiva.
4. Como professor, entre em Meus cursos. Adicione módulos e aulas e use as setas para ordenar. Cada aula enviada precisa de texto, vídeo HTTPS do YouTube ou Vimeo, ou material. O vídeo incorporado depende das permissões do provedor e pode ser compartilhado fora da plataforma.
5. Salve o rascunho e envie para aprovação. O envio fica bloqueado para edição até uma decisão. No painel administrativo, entre em Aguardando aprovação. Teste rejeitar com justificativa, corrigir e reenviar. Depois aprove. A versão vigente é a aprovada com maior número. Cada nova rodada preserva as decisões anteriores e a publicação comercial.
6. Para e-books novos, salve os dados e envie o PDF antes de publicar. Os e-books de demonstração do seed são fichas de catálogo sem arquivos. Ao despublicá-los, será necessário anexar o PDF para republicar.

### Arquivos

As capas aceitam JPEG, PNG ou WebP até 2 MB e 16 milhões de pixels. O servidor as converte para WebP. E-books e materiais aceitam PDF de até 3 MB. Envie um PDF por aula de cada vez, até dez por aula. Para envios grandes, salve em etapas de até 3,8 MB. A validação de formato não substitui uma análise antimalware.

As rotas de arquivos verificam a conta e o vínculo antes de entregar conteúdo restrito. Administradores acessam os PDFs e professores vinculados acessam os materiais de seus cursos. Alunos com acesso vigente podem baixar o e-book e os arquivos da versão aprovada em Meus pedidos. As versões usam identificadores estáveis de módulos e aulas. Arquivos substituídos permanecem privados no armazenamento. Ainda não há limpeza automática de objetos sem referência.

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
