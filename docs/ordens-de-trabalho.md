# Ordens de trabalho

## Percurso interno

1. Registar o pedido, concluir a [visita atribuída](visitas-tecnicas.md) quando aplicável e preparar o orçamento.
2. Registar a decisão do cliente no orçamento como habitualmente. A aceitação não abre uma ordem por si só.
3. Na versão aprovada, escrever, se necessário, uma nota operacional visível ao técnico e selecionar **Criar ordem de trabalho**. Não pôr preços, condições comerciais nem notas de orçamento no texto operacional. Se a ordem já existir, aparece **Abrir ordem de trabalho**. Também é possível abrir ordens pela lista do menu Operação.
4. Na ordem, escolher um técnico responsável ativo com acesso ao módulo (ou um perfil de administração). A ordem passa de **Por atribuir** para **Atribuída**. Pode mudar-se o responsável antes da conclusão.
5. Usar **Iniciar execução** e depois **Concluir ordem**. O MVP não reabre ordens concluídas. Não trata horas, consumos, anexos, assinaturas ou faturação.

## Origem, permissões e auditoria

A ordem guarda ligações para a versão aprovada do orçamento, a versão original do pedido e o cliente. O serviço guarda a referência, o local, o nome comercial que constava no orçamento e os valores aprovados em cêntimos, sem voltar a calcular preços nem copiar custos, margens, comprovativos ou notas internas. Uma aprovação anterior sem montantes completos e coerentes não permite criar a ordem. Não há criação em massa para aprovações antigas.

- Para o perfil **Técnico**, **Visualizar** mostra apenas ordens das quais é responsável. Mostra nome do cliente, local, contacto, estado, nota operacional e trabalhos a executar, sem preços, descontos, IVA, totais, referências comerciais ou metadados de aprovação. A migração 0024 impede o Técnico de ler a tabela de ordens diretamente e limita a leitura a uma projeção própria, com campos operacionais explícitos na API e na base de dados. Em ordens ativas, mostra só as últimas contagens registadas para os artigos associados, sem valorização, reservas ou garantia de stock atual. Se outro responsável for atribuído, a ordem deixa de estar disponível para o técnico anterior. Com **Editar**, o técnico pode iniciar e concluir as próprias ordens, sem criar ordens nem gerir responsáveis.
- Os limites do perfil Técnico prevalecem sobre permissões individuais antigas. Orçamentos/PDF, Faturação, Contas correntes, fichas gerais de clientes, Inventário e os históricos gerais de Pedidos/Agenda não são acessíveis. A Agenda técnica separada permite apenas visitas atribuídas. As notas comerciais ficam na origem e não são copiadas para a ordem. A nota da intervenção é um campo próprio.
- Para outros perfis com **Visualizar**, a lista inclui todas as ordens e os respetivos valores de venda. Comercial e Financeiro só têm acesso se lhes for concedida a permissão do módulo. As suas permissões existentes conservam-se.
- Para os perfis que não são técnicos, **Criar** exige também visualizar Pedidos e Orçamentos. Aprovar o orçamento continua a ser uma ação separada.
- **Editar** permite a um perfil autorizado que não seja técnico atribuir, reatribuir e avançar o estado. Não altera as ligações de origem nem os valores. Conflitos com outra edição obrigam a atualizar a ordem antes de tentar de novo.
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

O ensaio HTTP autentica contas fictícias, liga cliente, pedido e visita à versão certa do orçamento, regista a aprovação com outra conta e abre a ordem. Verifica a concorrência, a visibilidade por responsável, os montantes e a auditoria. Exercita ainda a política perante permissões comerciais antigas, a separação de notas e de valores, e consulta a base de dados com a role da API e a identidade de um técnico fictício. Nunca usar as credenciais ou bases de produção.

As migrações 0023 e 0024 e a nova API formam um conjunto de publicação. A 0023 move os valores aprovados para uma tabela interna com RLS, sem recalcular cêntimos, mudar permissões individuais armazenadas ou criar novos eventos para ordens existentes. A 0024 não altera os registos. A API anterior não deve voltar a servir utilizadores após a 0023. Ver [Publicação e recuperação](recuperacao-0023.md). Não há efeitos fora de `valuzy_core` nem movimentos de stock.
