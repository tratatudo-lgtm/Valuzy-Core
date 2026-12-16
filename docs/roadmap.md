# Roadmap

Cinco fases. Cada uma termina com algo demonstrável ponta a ponta, não com módulos soltos.

## Fase 0 — Fundação

Objetivo: base segura onde tudo o resto assenta.

- Estrutura do repositório, ambientes e variáveis.
- Schema inicial e migrações versionadas.
- Autenticação, sessão, perfis e permissões.
- Tenancy e RLS com testes.
- Esqueleto da API, tratamento de erros, validação e auditoria.
- Layout do backoffice e frente pública.

Critério de saída: entrar, sair, papéis diferentes veem coisas diferentes, dados de um tenant não aparecem noutro.

## Fase 1 — Comercial

Objetivo: da entrada pública ao orçamento aprovado.

- Pedido público de orçamento e marcação.
- Leads, conversas e visitas técnicas.
- Orçamentos com linhas, versões, envio e aprovação.
- Portal do cliente para ver e aprovar orçamentos.

Critério de saída: um pedido público entra, é trabalhado e termina em orçamento aprovado pelo cliente.

## Fase 2 — Operação

Objetivo: orçamento aprovado torna-se trabalho executado.

- Ordens de trabalho e máquina de estados.
- Agenda, atribuição e despacho.
- Checklists, fotos, horas, materiais e assinatura em campo.
- Consumo de stock ligado à ordem de trabalho.

Critério de saída: orçamento aprovado gera ordem de trabalho, é agendada, executada e fechada com assinatura.

## Fase 3 — Financeiro e compras

Objetivo: fechar o ciclo do dinheiro.

- Fatura a partir de ordem de trabalho concluída.
- Recebimentos, contas a receber e a pagar.
- Fornecedores, encomendas e receções.
- Relatórios de obra, cliente, técnico e margem.

Critério de saída: trabalho concluído gera fatura, recebimento registado e margem visível por obra.

## Fase 4 — Comunicação e escala

Objetivo: reduzir trabalho manual e abrir o sistema ao cliente.

- Email sincronizado e associado a leads e clientes.
- WhatsApp de entrada e saída na conversa do lead.
- Portal do cliente completo.
- Automações e apoio de IA sobre dados reais.
- Endurecimento final: backups, monitorização, revisão de segurança.

Critério de saída: a operação diária da Valuzy corre no sistema, sem folhas de cálculo paralelas.

## Ordem de trabalho técnica

Dentro de cada fase, a ordem é sempre: schema e migração, API com testes, interface, ligação ponta a ponta, revisão.
