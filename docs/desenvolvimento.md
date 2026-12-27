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

## Automações nativas

A [integração opcional com n8n](n8n.md) usa a mesma fila e oferece três workflows locais de decisão. Não é necessária para executar o projeto.

A migração de automações ativa o [Supabase Cron](https://supabase.com/docs/guides/cron) e agenda `fluent-automations` por minuto. A [Vercel Hobby](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) limita cada tarefa a uma execução diária. O [Supabase gratuito](https://supabase.com/pricing) pode pausar por inatividade. Enquanto o banco estiver parado, a fila não avança. Ao retomar, o processador busca os eventos vencidos por ordem de prazo. Confira a execução em Cron no Supabase e acompanhe o consumo de espaço dos históricos.

Cada operação grava seu evento com UUID e chave de deduplicação na mesma transação. O webhook continua responsável por confirmar o pagamento e conceder o acesso. O processamento posterior apenas avisa o aluno. A distribuição tenta atribuir imediatamente e aguarda um atendente elegível quando necessário. Abertura de chamado e ativação de disponibilidade reavaliam a fila. O vencimento ainda sem resolução alerta a administração e o responsável. A resolução solicita avaliação se ela continuar pendente.

Cada lote bloqueia até 50 eventos vencidos e ignora linhas já bloqueadas. Efeitos e histórico são confirmados juntos. Falhas transitórias têm até três tentativas por ciclo, com intervalos de um e cinco minutos. Erros de contrato encerram o ciclo imediatamente. O administrador pode reagendar apenas falhas definitivas. A solicitação fica registrada e preserva o histórico. As automações críticas não têm opção de desativação.

1. Abra a [central administrativa](http://localhost:3000/area/automacoes). Filtre por tipo ou estado e expanda o histórico. Use **Processar lote disponível** para antecipar a próxima passagem sem adiantar vencimentos futuros.
2. Resolva um chamado de teste e consulte [Notificações](http://localhost:3000/area/notificacoes) com a conta do aluno. Marque a solicitação como lida e abra o link para avaliar.
3. No ciclo seguinte, confira a prévia em **E-mail de teste**. O adaptador grava assunto, conteúdo e destinatário interno em `test_mail`. Não usa SMTP, Mailpit nem endereços reais.
4. Para simular indisponibilidade, erros permanentes e reprocessamento, use o comando PowerShell da seção anterior trocando `support.sql` por `automation.sql`. O teste reverte as alterações ao terminar.

## Indicadores

Abra [Indicadores](http://localhost:3000/area/indicadores) em Minha área. O período padrão abrange hoje e os 29 dias anteriores. O PostgreSQL converte as datas de Brasília para o intervalo entre a meia-noite inicial, inclusiva, e a meia-noite seguinte ao último dia, exclusiva. Rejeita datas inválidas, períodos invertidos e páginas inválidas. As tabelas de produtos e cursos mostram dez linhas por página. Os totais usam todas as linhas filtradas.

O administrador vê os quatro painéis. O professor vê apenas Educação para os cursos a que está vinculado atualmente. O atendente vê apenas Atendimento sob sua responsabilidade. A função SQL consulta o perfil ativo da sessão, sem aceitar IDs de usuários como filtros. Alunos, visitantes e contas inativas não recebem indicadores.

### Comercial

- Pedidos pagos são os pedidos aprovados no Stripe Sandbox com `paid_at` no período. Pedidos pendentes, cancelados e recusados ficam fora da soma.
- Receita é a soma de `total_cents` dos pedidos pagos. Ticket médio é a receita dividida pelo número desses pedidos, arredondado para o centavo mais próximo na apresentação.
- Cada item de pedido pago vale uma unidade, inclusive renovação. Produtos mais vendidos são ordenados por unidades em ordem decrescente, com desempate pelo título atual e pelo ID. A barra representa unidades do produto divididas pelo total de itens.

### Educação

- Uma matrícula elegível é um par aluno e curso com acesso que intersecta o período e ao menos uma aula na última versão aprovada até o fim do intervalo. O histórico de concessões complementa a vigência atual. Renovações não duplicam matrículas. E-books ficam de fora.
- Progresso individual é a quantidade de aulas dessa edição concluídas até a data final dividida pela quantidade de aulas da edição, inclusive opcionais. Conclusões anteriores ao início contam. Matrículas sem conclusão entram com zero.
- Progresso médio é a soma dos progressos individuais dividida pelas matrículas elegíveis. Taxa de conclusão é a quantidade com todas as aulas concluídas dividida pelas matrículas elegíveis. Cada matrícula tem o mesmo peso.

### Atendimento

- Tempo médio de resolução é a soma dos intervalos corridos entre abertura e resolução dividida pelo número de chamados resolvidos no período. O formato é horas, minutos e segundos. Para o atendente vale o responsável na resolução.
- CSAT é a quantidade de notas 4 ou 5 dividida pelo total de avaliações registradas no período. A data e o responsável são os do evento de avaliação. Um chamado sem nota não reduz a satisfação.

### Automações

- A base é a execução com término no período e resultado concluído ou falha definitiva. Cada ciclo de reprocessamento finalizado conta separadamente. Pendências, esperas, indeterminados, repetições intermediárias, eventos ignorados e ações administrativas ficam fora.
- Taxa de sucesso é a quantidade concluída dividida pelo total finalizado.
- Taxa de fallback é a quantidade de execuções finalizadas com registro de fallback no mesmo evento, ciclo e tentativa dividida pelas finalizadas dos três tipos elegíveis (distribuição, atraso e avaliação), independentemente do modo. O aviso de fallback e a aplicação nativa contam juntos. Compras, e-mails e avisos de atribuição ficam fora desse denominador.

As proporções são exibidas em porcentagem com até uma casa decimal. Sem denominador, a tela mostra um traço. Sem registros elegíveis, mostra o estado vazio. Para validar fórmulas e isolamento, execute em PowerShell na raiz do projeto com o banco local ativo. O teste reverte as alterações.

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
Get-Content -Raw -Encoding utf8 tests/integration/indicators.sql | docker exec -i supabase_db_fluent psql -U postgres -v ON_ERROR_STOP=1
```

## Ambiente hospedado

Configure o Supabase com as migrações, [modelos de e-mail](../supabase/templates), URLs de redirecionamento e senha mínima de oito caracteres com maiúscula, minúscula, número e símbolo. Use as chaves desse projeto na Vercel e mantenha `SUPABASE_SECRET_KEY` somente no servidor.
