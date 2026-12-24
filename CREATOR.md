# Creator DNA
A aplicação roda em Node.js 24 com npm ci e node dna-server.cjs. Execute node --test dna.test.cjs. Na Railway, o Dockerfile inicia boot.cjs para ajustar a propriedade do volume /data antes de executar como usuário sem privilégios. Mantenha uma única réplica SQLite. O código não contém credenciais.

## Configuração
- PORT=3000 e CREATOR_DB=/data/creator.sqlite em um volume persistente.
- CREATOR_DOMAIN opcional, apenas o host HTTPS. Sem essa variável, usa RAILWAY_PUBLIC_DOMAIN. A página, o retorno e os pedidos precisam usar a mesma origem.
- CREATOR_STRIPE_TEST_KEY e CREATOR_WEBHOOK_SECRET para o destino de teste /webhook.
- CREATOR_STRIPE_LIVE_KEY restrita a sessões de Checkout, CREATOR_WEBHOOK_LIVE exclusivo do destino de produção /webhook/live. Evento checkout.session.completed. Testar permissões antes da divulgação.
- RESEND_API_KEY com acesso de envio e CREATOR_FROM como endereço simples de um domínio verificado. Desative rastreamento de cliques para links de recuperação.
- CREATOR_LIVE=1 ativa cobranças reais. Sem essa opção, o checkout fica em teste. Consulte /healthz para modo e disponibilidade de configuração. Este endpoint não garante entrega do provedor.

## Testes de lançamento
Confirme DNS e HTTPS. Cadastre o remetente e valide o domínio no Resend. Teste uma compra de sandbox com e-mail controlado pelo responsável. Feche a aba, solicite o link e abra em outro navegador. Confira o perfil e o dia 30. Tente reutilizar o link. Só depois mude para produção. Em caso de falha, remova CREATOR_LIVE e reimplante. Compras de teste e reais são separadas.

## Dados
Recuperação para novas compras registradas com o envio configurado. Respostas e ID da sessão por até 48 horas se pendente e 30 dias após confirmação. A busca usa um hash do e-mail normalizado. Links individuais de 15 minutos, confirmação manual, cookie HttpOnly de até sete dias. O armazenamento local da aba é usado para a tentativa em andamento. O PDF pode ser salvo na impressão do navegador.