# Nexo

Teste recreativo em português, inglês e espanhol com 30 questões autorais. Sem estimativa clínica de QI.

## Prévia

Com Node 24, execute node build.js e abra Nexo.html. A prévia contém o gabarito e exibe a revisão gratuitamente. Nunca publique esse arquivo como versão paga.

Use o seletor de idioma ou os parâmetros ?lang=pt, ?lang=en e ?lang=es. Os níveis básico, intermediário e avançado têm dez perguntas cada. A progressão é editorial e não foi calibrada clinicamente.

Depois de concluir a tentativa, abra a revisão e escolha Relatório PDF. Digite o nome para habilitar o certificado de conclusão. O nome não é enviado ao servidor. Cada botão abre uma impressão independente em A4. Escolha Salvar como PDF. A data usa o horário local da tentativa.

## Servidor

1. Use Node 24, npm ci e npm test. Copie .env.example para .env no desenvolvimento. Use segredos gerenciados na hospedagem.
2. Configure APP_ORIGIN com a origem HTTPS sem barra final, DB_PATH em disco privado persistente e QUIZ_SERVICE_KEY com 32 bytes aleatórios em base64url para a API privada /orders. Gere com node -p "require('node:crypto').randomBytes(32).toString('base64url')". Restrinja /orders na borda. A interface usa /attempt e dispensa um serviço externo de correção.
3. Configure STRIPE_SECRET_KEY com a chave de teste. No ambiente de testes do Stripe, registre https://SEU-DOMINIO/webhook para checkout.session.completed e salve o segredo da assinatura em STRIPE_WEBHOOK_SECRET. Execute npm start. Use uma única instância com HTTPS e limite requisições por cliente no proxy. Não sirva a pasta do repositório como conteúdo estático.
4. Abra /, responda ao teste e valide a compra em sandbox. Verifique a entrega do evento e o desbloqueio na mesma sessão do navegador. Os testes locais simulam a criação de sessões e usam o verificador de assinatura do SDK.

O navegador envia apenas índices de respostas para /attempt. O servidor devolve total e identificador e grava um cookie HttpOnly por tentativa. /create-checkout-session cobra US$ 9,99 uma vez. /results exige o cookie e a confirmação do pagamento. Guarde o link de retorno para rever o relatório no mesmo navegador. Tentativas expiram em sete dias e a limpeza é horária. Sem recuperação de conta ou revogação automática por reembolso. Antes de vender, revise privacidade, termos e atendimento.


## Ambiente de teste

Esta versão recusa chaves de produção e ignora eventos de produção. O Dockerfile usa Node 24. Monte um volume persistente em /data com permissão de escrita para o usuário node. Use uma instância e configure a verificação HTTP em /healthz. O endpoint verifica a leitura do banco e a configuração local, sem consultar o Stripe. APP_ORIGIN deve apontar para a mesma origem HTTPS usada para iniciar e concluir a compra. Não misture domínios na mesma tentativa.
