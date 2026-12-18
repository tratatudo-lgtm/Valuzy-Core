# Visitas atribuídas

## Percurso

1. Gestão ou Comercial regista o pedido. Gestão marca a visita e atribui um responsável com acesso à Agenda.
2. Em **Visitas atribuídas**, o técnico consulta apenas as suas visitas. A ficha mostra data, estado, nome do cliente, morada da intervenção e contacto, sem consultar a ficha geral do cliente ou do pedido.
3. A ficha técnica tem campos separados para observações, medições, materiais necessários e resultado. Pode guardar antes de concluir. A conclusão exige resultado e só fica disponível depois da hora de início. Não é possível voltar a editar uma visita concluída ou cancelada.
4. A gestão continua a usar a Agenda geral para marcar, remarcar, reatribuir e acompanhar visitas. Pode consultar o levantamento na Agenda. Os perfis autorizados a preparar o orçamento veem a ficha concluída no contexto interno, se também tiverem acesso à Agenda e ao pedido. O levantamento não é copiado para o PDF comercial.
5. O orçamento segue para aprovação e depois para [Ordens de trabalho](ordens-de-trabalho.md).

## Permissões e dados

- Para Técnico, **Visualizar** em Agenda permite consultar só as próprias visitas atribuídas. **Editar** permite guardar e concluir essas visitas. Criar, reatribuir, cancelar, a Agenda geral e a vista geral de Pedidos não estão disponíveis a Técnico. Ter uma permissão individual antiga não abre esses percursos.
- API e base de dados verificam a atribuição e o acesso em cada consulta ou operação. A reatribuição retira o acesso ao técnico anterior. O novo responsável pode continuar a ficha operacional dessa visita. As versões da visita e da ficha evitam sobrescritas em concorrência. A lista e a ficha verificam de novo ao regressar à página ou recuperar o foco. A ficha tem ainda **Atualizar ficha**. Se a consulta falhar, o ecrã retira os dados e o formulário; a perda de acesso também retira a ficha quando é detetada ao guardar. A reatribuição não consegue apagar dados que já tenham sido vistos, copiados ou registados fora da aplicação.
- O registo técnico fica em `valuzy_core.visit_technical_reports`. Notas e resultados antigos da Agenda, descrição livre e notas do pedido, preços, custos, descontos, margens e faturação não são copiados nem devolvidos ao técnico. Usar os campos técnicos apenas para informação operacional; não escrever condições comerciais ou preços neles.
- A auditoria regista quem guardou ou concluiu e a visita correspondente, sem incluir o texto da ficha. A consulta geral de auditoria continua reservada.

## Validação antes de publicar

A migração 0023 isola a ficha e conserva visitas legadas. O ensaio local documentado em [Ordens de trabalho](ordens-de-trabalho.md) usa contas e registos fictícios em PostgreSQL descartável. Verifica acesso cruzado, consulta sem Edição, reatribuição, versões, conclusão e encaminhamento para a gestão. Não executar o ensaio contra produção.
