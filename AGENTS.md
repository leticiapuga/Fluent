# Fluent

- Escola fictícia de inglês e espanhol para portfólio. Interface pt-BR, responsiva, meta WCAG 2.2 AA. Apresentar identidade visual antes das telas principais.
- Inspecionar repositório, dependências e decisões pendentes. Apresentar plano antes de cada etapa. Preservar trabalho existente, limitar o escopo e aguardar aprovação entre etapas.
- Monólito modular em src/modules. Next.js App Router, TypeScript estrito, Tailwind e shadcn/ui. Domínio independente de frameworks. Evitar abstrações antecipadas e dependências desnecessárias.
- Vercel e Supabase gratuitos. Dados fictícios, Stripe apenas em testes, sem IA paga. Automações nativas por padrão, n8n opcional. Persistir eventos e garantir idempotência. Sem timers em memória para agendamentos.
- Validar no servidor com Zod. RBAC e RLS, verificar titularidade e conta ativa. Cadastro público só de aluno. Arquivos privados. Nunca expor segredos, dados pessoais ou erros internos. Versionar migrações.
- Testar regras, persistência e jornadas. Executar format:check, lint, typecheck, test, build e test:e2e conforme aplicável. Relatar resultados reais, arquivos, limitações, validação manual e sugestão de commit.

## Registro

Etapa 02 implementa identidade com Supabase Auth. Antes de cada operação protegida valide session() e aplique RLS com conta ativa. Perfis vêm de public.profiles, nunca de metadados editáveis. Chave secreta só no servidor para convites. Use npm run test:local com Supabase e Mailpit locais.

Etapa 03 adota verde-petróleo, marfim, coral, lima, Manrope e Inter. Catálogo público em src/modules/catalog com RLS e seed local. Exibir somente produtos publicados. Sem pagamentos nesta etapa. Ambiente externo pendente.

Etapa 04 usa src/modules/education e Storage privado. Preservar IDs, versões e histórico. A maior versão aprovada é a vigente. Publicação comercial independente. Verificar vínculo em cada operação. Pendente limpeza de arquivos sem referência.

Etapa 05 usa src/modules/commerce e src/modules/payments. Recalcular preços em centavos no banco, preservar condições do pedido e liberar acesso apenas pela transação de confirmação do webhook assinado em Sandbox. Validar vigência em cada download. Consulte docs/stripe-sandbox.md.

Etapa 06 usa src/modules/learning. Preservar progresso por aluno, produto e ID estável da aula. Considerar a edição aprovada vigente. Validar acesso no banco a cada consulta de conteúdo e gravação de atividade. Consumir URLs temporárias de PDFs somente no servidor.

Etapa 07 usa src/modules/support. Restringir leitura por RLS e alterações às funções transacionais. Distribuir pela categoria, disponibilidade e menor carga ativa. Não reiniciar nem pausar o prazo em trocas de status ou de responsável. Executar tests/integration/support.sql apenas no banco local.

Etapa 08 usa src/modules/automation e a outbox transacional no PostgreSQL. Manter pagamento e concessão de acesso na transação do webhook. Efeitos internos e prévias de e-mail usam chaves únicas. Supabase Cron processa os eventos vencidos por minuto. Execute tests/integration/automation.sql somente no Supabase local.

Etapa 09 mantém o modo nativo por padrão. Apenas distribuir, atraso e avaliar aceitam decisões do n8n, sem credenciais do banco. A confirmação passa pelo Fluent e exige a reserva vigente. Nunca reenviar ou executar fallback em um evento indeterminado sem conciliação. Consulte docs/n8n.md.

Etapa 10 usa src/modules/indicators e a função indicator_report. Derivar o escopo do perfil ativo no banco e retornar somente agregados. Preservar os critérios documentados em docs/desenvolvimento.md. Executar tests/integration/indicators.sql somente na base local.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
