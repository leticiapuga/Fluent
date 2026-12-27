# n8n opcional no Fluent

O padrão é **Nativo**. Mantenha as três opções em Nativo e as duas variáveis N8N vazias no ambiente público. Use bancos diferentes para publicação e demonstração local, pois as preferências pertencem à base. Pagamentos, acessos e notificações ficam no Fluent. Nenhum workflow recebe chaves do Supabase ou do Stripe, nomes, mensagens, endereços de e-mail ou dados de cartão.

## Preparar a demonstração

1. Use o [ambiente local](../README.md) com Docker, Node 22.14+ da linha 22 e uma conta de administrador. Execute `npx.cmd supabase migration up --local` na raiz. Aplique também as migrações da Etapa 08 se estiver atualizando uma base antiga. O código exige as variáveis do Supabase, incluindo a chave secreta de servidor.
2. No PowerShell, execute os comandos abaixo em um terminal separado. O teste de integração usou n8n 2.8.4. Se o n8n ainda não estiver instalado, use `npx.cmd n8n` na última linha. Não use túneis.

```powershell
$env:N8N_LISTEN_ADDRESS = "127.0.0.1"
$env:N8N_HOST = "127.0.0.1"
$env:N8N_PORT = "5678"
n8n.cmd start
```

3. Abra [o editor local](http://127.0.0.1:5678) e crie a conta local se necessário. Gere um token aleatório privado. Este comando copia o valor para a área de transferência sem mostrá-lo no terminal.

```powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | Set-Clipboard
```

4. No `.env.local` do Fluent, defina `N8N_URL=http://127.0.0.1:5678` e cole o token em `N8N_TOKEN`, sem espaços nem quebra de linha. A URL deve conter apenas a origem, sem barra no final. O token deve ter de 32 a 128 letras, números, traços ou sublinhados. Reinicie `npm run dev`.
5. Crie no n8n uma credencial **Header Auth** com **Name** igual a `X-Fluent-Token` e **Value** igual ao mesmo token. Não use a chave de API do n8n. Limpe a área de transferência depois de colar o valor.
6. Crie um workflow por arquivo. No menu de três pontos escolha **Import from File**, selecione o JSON, abra o nó **Entrada**, associe a credencial Header Auth, salve e publique. Repita para os três arquivos. O Fluent chama as URLs de produção do n8n local, com prefixo `/webhook/`, sem usar o botão de escuta temporária.

| Arquivo                                   | Caminho POST      | Resultado esperado                                                                                                   |
| ----------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| [distribuir.json](../n8n/distribuir.json) | fluent-distribuir | Classifica por categoria e recomenda encaminhar por prioridade. O banco escolhe o atendente elegível de menor carga. |
| [atraso.json](../n8n/atraso.json)         | fluent-atraso     | Recomenda alertar se o prazo venceu e o chamado continua aberto.                                                     |
| [avaliar.json](../n8n/avaliar.json)       | fluent-avaliar    | Recomenda solicitar avaliação após resolução se ainda não existir nota.                                              |

7. Em [Central de automações](http://localhost:3000/area/automacoes), abra **Mecanismos de execução** e clique em **Testar conexão com n8n**. Os três endpoints devem responder `pong` sem gerar efeitos. Escolha o modo de cada automação e clique em **Salvar mecanismo** em cada formulário.

## Testar de ponta a ponta

Configure um atendente disponível em Pagamentos. Como aluno, abra um chamado de pagamento. O Fluent tenta despachar a distribuição após a resposta da aplicação. Na central, procure o evento e confira **Histórico de execução**. Espere a decisão do n8n e a execução nativa. Um chamado sem candidato fica aguardando disponibilidade.

Para testar atraso sem esperar quatro horas, use somente uma base local de testes. Pegue o UUID do chamado descartável na URL e substitua o texto entre aspas no comando abaixo. Isso altera o prazo desse chamado.

```powershell
docker exec supabase_db_fluent psql -U postgres -c "update public.tickets set due_at=now()-interval '1 minute' where id='UUID_DO_CHAMADO_DE_TESTE' and resolved_at is null;"
```

Clique em **Processar lote disponível**. Verifique o alerta nas notificações da administração. Em seguida, como atendente, inicie e resolva o chamado. Processe o lote novamente e abra as notificações do aluno antes de avaliar. A entrega do e-mail de teste fica para o próximo lote.

O Cron do Supabase prepara os eventos vencidos por minuto. Para enviar as decisões externas sem abrir a central, execute `npm.cmd run workflows` na raiz, com o n8n ativo. Cada chamada processa até dez envios e termina. Para uma demonstração contínua, use o Agendador de Tarefas do Windows uma vez por minuto enquanto o usuário estiver conectado. Use `cmd.exe`, argumentos `/c npm.cmd run workflows`, pasta inicial na raiz do projeto e a opção de não iniciar outra instância enquanto uma estiver ativa. O projeto não instala tarefas no sistema. Um lote da central também prepara e despacha até cinco decisões. Não use dois bancos com a mesma configuração de teste.

## Falhas e conciliação

- **Nativo** mantém o processamento dentro do PostgreSQL.
- **n8n** exige decisão válida. Falha comprovadamente anterior ao envio segue a política limitada da fila. Recusa de autenticação exige correção e reprocessamento. Se o despachante não pegar o evento em dois minutos, o monitor o trata como não enviado no próximo ciclo.
- **Automático** admite retorno ao nativo somente com prova de que não houve envio, como conexão recusada ou evento ainda sem reserva. Para testar, desligue o n8n antes de iniciar um novo chamado e confira o histórico.
- **Indeterminado** bloqueia repetição e fallback. Exemplos incluem timeout de cinco segundos, conexão perdida, resposta incompatível e reserva sem confirmação por mais de um minuto. A alteração do modo não libera esse bloqueio.

No painel de execuções do n8n confira o campo `body.key` da entrada e o resultado final da mesma execução. O valor é `fluent:<UUID do evento>`, também transmitido em `Idempotency-Key`. Na central selecione o resultado confirmado e marque a conferência. O banco valida novamente a situação atual antes de aplicar o efeito. Se houver prova de que a execução não ocorreu, escolha a opção de reagendar. Se faltarem evidências, mantenha o evento indeterminado. Um histórico apagado não comprova ausência de execução.

Os JSONs contêm apenas decisões sem efeitos externos. Não acrescente envios ou gravações sem implementar deduplicação e consulta de resultado no próprio serviço. Para desligar a integração, volte os três mecanismos para Nativo, confira as pendências já reservadas e então remova as variáveis opcionais.

## Testes automatizados

Use `npm run test:local` com os modos nativos. O teste SQL abaixo isola as preferências em uma transação, testa confirmação duplicada, fallback, timeout, reconciliação e reprocessamento e desfaz suas alterações.

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
Get-Content -Raw -Encoding utf8 tests/integration/workflows.sql | docker exec -i supabase_db_fluent psql -U postgres -v ON_ERROR_STOP=1
```
