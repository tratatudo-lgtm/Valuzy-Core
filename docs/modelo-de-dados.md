# Modelo de dados

Primeira proposta, centrada na ordem de trabalho. Todos os registos de negócio levam `tenant_id`, `created_at`, `updated_at` e autoria.

## Identidade e acesso

- **tenant** — a empresa. Nome, dados fiscais, configuração.
- **user** — utilizador do backoffice. Email, nome, estado.
- **membership** — liga utilizador a tenant, com perfil.
- **role / permission** — perfis e permissões por módulo.
- **client_user** — liga um utilizador externo a um cliente do portal.

## Clientes

- **client** — nome, NIF, contactos, morada, origem, estado.
- **client_contact** — contactos adicionais de um cliente.
- **site** — local do trabalho: morada, referência, coordenadas, instruções de acesso.

## Entrada e comercial

- **lead** — origem (público, WhatsApp, email, telefone), estado, responsável, cliente ou contacto, descrição.
- **conversation** — thread associada a lead ou cliente, canal e identificador externo.
- **message** — mensagem individual, direção, autor, conteúdo, anexos.
- **site_visit** — visita técnica: data, técnico, relatório, fotos, resultado.
- **quote** — orçamento: cliente, site, estado, versão, validade, totais.
- **quote_item** — linha: descrição, quantidade, preço, imposto, artigo opcional.
- **quote_event** — envio, visualização, aprovação, rejeição, com data e autor.

## Operação

- **work_order** — entidade central: cliente, site, origem (quote, lead, avulso), estado, prioridade, responsável, datas previstas e reais, totais.
- **work_order_assignment** — técnicos atribuídos, função, períodos.
- **work_order_task** — checklist: descrição, estado, ordem, obrigatória.
- **work_order_time** — horas por técnico, início e fim, tipo.
- **work_order_material** — material consumido, artigo, quantidade, custo.
- **work_order_photo** — fotos e anexos, com momento e autor.
- **work_order_note** — observações internas e de cliente.
- **work_order_signature** — assinatura de conclusão, autor, data, documento.
- **work_order_status_history** — transições de estado, com autor e motivo.

## Catálogo, stock e compras

- **item** — artigo ou serviço: referência, descrição, unidade, preço, imposto, controlo de stock.
- **warehouse** — armazém ou viatura.
- **stock_movement** — entrada, saída, ajuste, consumo, com origem e documento.
- **supplier** — fornecedor.
- **purchase_order** — encomenda a fornecedor, estado, linhas.
- **purchase_order_item** — linha de encomenda.
- **goods_receipt** — receção de encomenda.

## Financeiro

- **invoice** — fatura: cliente, série, número, estado, datas, totais, origem (work_order).
- **invoice_line** — linha de fatura.
- **payment** — recebimento ou pagamento, meio, data, valor, documento.
- **financial_document** — documentos diversos (nota de crédito, recibo, guia).
- **expense** — despesa operacional não ligada a compra.

## Comunicação e configuração

- **email_account** — conta de email, configuração cifrada, estado de sincronização.
- **email_message** — mensagem sincronizada, ligação a lead, cliente ou ordem de trabalho.
- **integration** — configuração de WhatsApp, IA e assinatura, por tenant.
- **audit_log** — ações relevantes, utilizador, entidade, antes e depois.

## Relações principais

```
client 1--n site
client 1--n lead
lead 1--n conversation 1--n message
lead 1--1 site_visit
lead 1--n quote 1--n quote_item
quote 1--1 work_order
work_order 1--n work_order_task / time / material / photo / note
work_order 1--1 invoice 1--n invoice_line
invoice 1--n payment
item 1--n stock_movement
work_order 1--n stock_movement (consumo)
supplier 1--n purchase_order 1--n purchase_order_item
```

## Regras

1. Ordem de trabalho sem cliente e site não é válida.
2. Orçamento aprovado gera ordem de trabalho, nunca duplica dados de cliente.
3. Consumo de material cria movimento de stock, não atualiza saldo diretamente.
4. Fatura nasce de ordem de trabalho concluída; correções fazem-se por nota de crédito.
5. Transições de estado são registadas, não sobrescritas.
6. Valores monetários em cêntimos inteiros, para evitar erros de arredondamento.
