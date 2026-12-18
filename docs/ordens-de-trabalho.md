# Ordens de trabalho

## Percurso interno

1. Registar o pedido, concluir a visita quando aplicável e preparar o orçamento.
2. Registar a decisão do cliente no orçamento como habitualmente. A aceitação não abre uma ordem por si só.
3. Na versão aprovada, selecionar **Criar ordem de trabalho**. Se já existir, aparece **Abrir ordem de trabalho**. Também é possível abrir ordens pela lista do menu Operação.
4. Na ordem, escolher um técnico responsável ativo com acesso ao módulo (ou um perfil de administração). A ordem passa de **Por atribuir** para **Atribuída**. Pode mudar-se o responsável antes da conclusão.
5. Usar **Iniciar execução** e depois **Concluir ordem**. O MVP não reabre ordens concluídas. Não trata horas, consumos, anexos, assinaturas ou faturação.

## Origem, permissões e auditoria

A ordem guarda ligações para a versão aprovada do orçamento, a versão original do pedido e o cliente. O serviço guarda a referência, o local, o nome comercial que constava no orçamento e os valores aprovados em cêntimos, sem voltar a calcular preços nem copiar custos, margens, comprovativos ou notas internas. Uma aprovação anterior sem montantes completos e coerentes não permite criar a ordem. Não há criação em massa para aprovações antigas.

- **Visualizar** permite consultar o módulo e os valores de venda aprovados, sem dar acesso ao módulo de Orçamentos. Aplicar essa permissão apenas a funcionários que devam consultar as ordens. O alcance da permissão é por módulo, não por técnico atribuído, como nos outros módulos.
- **Criar** exige também visualizar Pedidos e Orçamentos. Não exige permissão de aprovar o orçamento, e esta última não concede permissão para abrir ordens.
- **Editar** permite atribuir, reatribuir e avançar o estado; não permite modificar as ligações de origem nem os valores. Conflitos com outra edição obrigam a atualizar a ordem antes de tentar de novo.
- Criação, atribuição e alterações de estado ficam na auditoria com autor, versão e valores operacionais anterior/novo. As permissões existentes de consulta da auditoria mantêm-se.

A base de dados usa uma chave única sobre `(request_id, quote_revision)`. O mesmo pedido de criação, repetido ou simultâneo, devolve a ordem existente. A inserção e a auditoria ficam na mesma transação.

## Ensaio isolado

Preparar uma instância PostgreSQL local descartável, sem dados reais, com base vazia `valuzy_test` ou `valuzy_test_<sufixo>`. Criar as roles locais `anon`, `authenticated` e `service_role`, aplicar todas as migrações e permitir login à role `valuzy_app` apenas nessa instância. Executar:

```sh
npm ci
npm run typecheck
npm test
npm run build
export WORK_ORDERS_TEST_ADMIN='<URL local de administração>'
export DATABASE_URL='<URL local com a role valuzy_app>'
psql "$WORK_ORDERS_TEST_ADMIN" -X -v ON_ERROR_STOP=1 -f supabase/tests/quote_lifecycle.sql
node apps/api/scripts/work-orders-smoke.mjs
```

O ensaio HTTP autentica contas fictícias, liga cliente, pedido e visita à versão certa do orçamento, regista a aprovação com outra conta e abre a ordem. Também verifica concorrência, permissões, montantes e auditoria. Deixa os dados fictícios na base descartável para inspeção. Nunca usar as credenciais ou bases de produção.

Antes de publicar, rever a migração `0021_work_orders.sql` e verificar a recuperação em ambiente de validação. Aplicar apenas ao esquema `valuzy_core` antes de pôr a nova API em serviço. A passagem por produção é uma etapa separada. Não há alterações ao Diamante nem movimentos de stock.
