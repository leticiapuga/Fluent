# Pagamentos no Stripe Sandbox

## Preparar o ambiente local

1. Com o Docker e o Supabase local ativos, execute `npx supabase migration up --local` na raiz do Fluent. Preserve as três variáveis do Supabase em `.env.local`, inclusive `SUPABASE_SECRET_KEY` exclusiva do servidor.
2. No Dashboard do Stripe, selecione ou crie um **Sandbox** no seletor de contas. Abra as [chaves de API](https://docs.stripe.com/keys) do ambiente de testes. Copie apenas a chave secreta que começa com `sk_test_` para `STRIPE_SECRET_KEY` em `.env.local`. Defina `APP_URL=http://localhost:3000`, sem barra final. O Checkout hospedado recebe os itens do pedido em reais. Dispensa chave pública e cadastro manual dos produtos no Stripe.
3. [Instale a CLI](https://docs.stripe.com/stripe-cli/install), execute `stripe login` e autorize pelo navegador. Confira se o ambiente selecionado corresponde ao da chave. Mantenha o terminal abaixo aberto.

```powershell
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,payment_intent.payment_failed --forward-to http://localhost:3000/api/stripe/webhook
```

4. Copie o segredo de assinatura `whsec_` exibido pela CLI para `STRIPE_WEBHOOK_SECRET` em `.env.local`. Nunca use prefixos NEXT_PUBLIC para segredos. Reinicie `npm run dev` em outro terminal. Sem as chaves é possível criar e cancelar um pedido local antes de iniciar o pagamento.
5. Acesse [o catálogo](http://localhost:3000/catalogo) com uma conta de aluno. Para testar o download, prefira um e-book publicado com PDF anexado. Alguns produtos demonstrativos têm apenas a ficha de catálogo.

## Validar

- Adicione um produto, confira preço e prazo, revise a compra e crie o pedido. A situação inicial deve ser pendente. Use o botão de pagamento do pedido para abrir a sessão vinculada ao Fluent. Eventos genéricos da CLI não incluem os identificadores do pedido e da tentativa.
- Para aprovação use o cartão de teste `4242 4242 4242 4242`, validade futura e três dígitos de CVC. Use apenas [dados fictícios do Stripe](https://docs.stripe.com/testing). Confira a resposta HTTP 200 no terminal e atualize **Meus pedidos**. O pedido aprovado deve abrir o conteúdo e mostrar o vencimento.
- Em outro pedido use `4000 0000 0000 0002` para recusa. Consulte o pedido em outra aba. A recusa permite tentar novamente na sessão aberta. Para cancelar, volte ao Fluent e clique em **Cancelar pedido**. Voltar pelo navegador mantém a sessão aberta.
- Antes do pagamento, acrescente `?success=true` à URL do pedido e confirme que o acesso permanece bloqueado. Os testes locais reproduzem entregas duplicadas e fora de ordem.

## Hospedagem futura na Vercel

Aplique as migrações no Supabase de demonstração. Configure as variáveis do Supabase, a chave de Sandbox e APP_URL com a origem HTTPS estável do projeto. No Workbench do mesmo Sandbox, em Webhooks, adicione um destino para eventos da conta, selecione os cinco eventos do comando acima e escolha eventos completos (snapshot). Use a URL pública da aplicação seguida de `/api/stripe/webhook`. Copie o segredo de assinatura **desse destino** para STRIPE_WEBHOOK_SECRET na Vercel e faça novo deploy. Verifique se o destino aceita POST sem login e responde 200 a eventos assinados. Mantenha o projeto de portfólio em Sandbox.

## Operação

A confirmação depende do [webhook assinado](https://docs.stripe.com/webhooks). Confira falhas de entrega no Workbench antes de reenviar. O banco registra cada evento e concede acesso uma única vez por item. Uma nova compra estende o prazo vigente. Se uma falha impedir o registro do identificador da sessão por mais de 23 horas, confira os metadados fluent_order e fluent_attempt no Sandbox e reconcilie a sessão antes de tentar novamente. O servidor bloqueia a recriação automática nessa situação para evitar uma segunda cobrança.

Execute `npm run test:local` com o Supabase local para validar o banco, o processamento de eventos assinados com segredos temporários e a jornada no navegador. A suíte não envia pagamentos ao Stripe.
