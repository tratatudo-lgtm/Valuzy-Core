# Arquitetura

## Forma geral

Aplicação web única, multi-tenant desde o início (mesmo que só a Valuzy a use), com três fronteiras claras:

- **Frente pública** — site, marcação e pedido de orçamento. Só leitura e criação de pedidos, sem acesso a dados internos.
- **Backoffice** — tudo o que é operação da empresa. Exige sessão e permissões.
- **Portal do cliente** — visão restrita do próprio cliente: pedidos, orçamentos, ordens de trabalho, faturas e documentos.

## Stack

- React + Vite + TypeScript no frontend, Tailwind, componentes no estilo shadcn.
- Express + TypeScript no backend, como única porta de entrada para dados.
- PostgreSQL (Supabase) como base de dados, com migrações SQL versionadas no repositório.
- Autenticação própria no backend (sessão/JWT emitido pelo servidor), com perfis e permissões.

A regra que evita repetir os erros anteriores: **o browser nunca fala diretamente com o Supabase para dados de negócio**. Fala com a API, e a API decide o que cada utilizador pode ver.

## Módulos

### Núcleo

- **Autenticação e utilizadores** — login, sessão, perfis (admin, comercial, técnico, financeiro, cliente), permissões por módulo e por tenant.
- **Clientes e locais** — cliente, contactos, locais/sites onde o trabalho acontece, histórico.
- **Ordens de trabalho** — entidade central. Estado, responsável, agendamento, materiais, horas, fotos, assinatura, ligação a orçamento e fatura.

### Entrada e comercial

- **Entrada multicanal** — formulário público, WhatsApp, email e registo manual, todos a criar o mesmo tipo de lead.
- **Leads e conversas** — estado do lead, origem, responsável, histórico de contacto.
- **Visitas técnicas** — agendamento, relatório, fotos, seguimento para orçamento.
- **Orçamentos** — linhas, versões, envio, aprovação ou rejeição pelo cliente, conversão em ordem de trabalho.

### Operação

- **Agenda e despacho** — atribuição de ordens de trabalho a técnicos, mapa diário, conflitos.
- **Execução em campo** — checklist, fotos, horas, materiais consumidos, observações, assinatura do cliente.
- **Inventário** — artigos, entradas, saídas, consumo ligado a ordens de trabalho.
- **Fornecedores e compras** — encomendas, receção, custo associado a obra.

### Financeiro

- **Faturação** — fatura a partir de ordem de trabalho concluída, séries e estados.
- **Contas a receber e a pagar** — vencimentos, recebimentos, pagamentos, tesouraria.
- **Relatórios** — por obra, por cliente, por técnico, margem e tesouraria.

### Comunicação e portal

- **Email** — contas, sincronização, envio, associação a clientes e leads.
- **WhatsApp** — entrada e saída de mensagens, ligação à conversa do lead.
- **Portal do cliente** — pedidos, orçamentos, ordens de trabalho, faturas e documentos.

## Decisões técnicas

1. **API como única porta.** Nada de consultas diretas do browser à base para dados internos.
2. **Tenant em todas as tabelas.** `tenant_id` obrigatório, com RLS ativa e políticas testadas.
3. **Migrações versionadas.** Cada alteração de schema é um ficheiro SQL no repositório, aplicado por ambiente.
4. **Estados explícitos.** Orçamento e ordem de trabalho têm máquinas de estados definidas, não campos livres.
5. **Integrações atrás de interface.** Email, WhatsApp, IA e assinatura ficam isolados para poderem ser trocados sem mexer no domínio.
6. **Tudo auditável.** Quem criou, alterou e quando, nos registos que importam.
7. **Base dedicada.** Um projeto Supabase exclusivo para o Valuzy Core. O schema é multi-tenant dentro dessa base; não se cria uma base por cliente nem se partilham tabelas com outros projetos.

## O que fica de fora nesta fase

Faturação certificada, integrações contabilísticas, aplicação móvel nativa e automações avançadas de IA. Entram depois de o fluxo principal estar fechado e testado.
