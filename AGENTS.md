# Fluent

- Escola fictícia de inglês e espanhol para portfólio. Interface pt-BR, responsiva, meta WCAG 2.2 AA. Apresentar identidade visual antes das telas principais.
- Inspecionar repositório, dependências e decisões pendentes. Apresentar plano antes de cada etapa. Preservar trabalho existente, limitar o escopo e aguardar aprovação entre etapas.
- Monólito modular em src/modules. Next.js App Router, TypeScript estrito, Tailwind e shadcn/ui. Domínio independente de frameworks. Evitar abstrações antecipadas e dependências desnecessárias.
- Vercel e Supabase gratuitos. Dados fictícios, Stripe apenas em testes, sem IA paga. Automações nativas por padrão, n8n opcional. Persistir eventos e garantir idempotência. Sem timers em memória para agendamentos.
- Validar no servidor com Zod. RBAC e RLS, verificar titularidade e conta ativa. Cadastro público só de aluno. Arquivos privados. Nunca expor segredos, dados pessoais ou erros internos. Versionar migrações.
- Testar regras, persistência e jornadas. Executar format:check, lint, typecheck, test, build e test:e2e conforme aplicável. Relatar resultados reais, arquivos, limitações, validação manual e sugestão de commit.

## Registro

Etapa 01 usa página provisória independente do Supabase e validação ao criar clientes. Sem esquema de negócio. Pendentes identidade visual, configuração externa e validação de serviços antes do uso.
