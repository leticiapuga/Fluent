# Fluent

Projeto de portfólio que simula uma escola online de inglês e espanhol. O aluno pode comprar cursos e e-books, acompanhar o progresso nas aulas e abrir chamados. Professores e administradores gerenciam os conteúdos, e a equipe de atendimento responde às solicitações.

Os produtos são fictícios e os pagamentos usam apenas o Stripe Sandbox.

## Tecnologias

- **Interface e aplicação** — Next.js 16, React 19, TypeScript, Tailwind CSS e shadcn/ui.
- **Dados e serviços** — Supabase (PostgreSQL, Auth e Storage), Zod e Stripe.
- **Testes e integração contínua** — Vitest, Playwright e GitHub Actions.

## Como rodar localmente

Com Node.js 22.14 ou superior da linha 22, npm e Docker Desktop em execução, abra o terminal na raiz do projeto.

```sh
npm ci
npx supabase start
npx supabase status
```

Copie [`.env.example`](.env.example) para `.env.local` se ainda não existir. Preencha as três variáveis do Supabase com a URL da API, a chave pública e a chave secreta exibidas pelo último comando. As chaves do Stripe são opcionais para explorar a loja.

```sh
npm run dev
```

Abra o [Fluent](http://localhost:3000). Para confirmar um cadastro, consulte a [caixa de e-mails local](http://localhost:54324).

[Guia de desenvolvimento](docs/desenvolvimento.md) · [Stripe Sandbox](docs/stripe-sandbox.md) · [Licença MIT](LICENSE)
