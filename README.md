# Valuzy Core

ERP operacional da Valuzy: um único sistema que cobre atendimento ao público, comercial, operação e financeiro, com a **ordem de trabalho como entidade central**.

Este repositório é o recomeço da base. Não é uma continuação do `Valuzy` nem do `Valuzy-VLN`: esses ficam como referência de domínio e de interface, mas não são deployados como estão.

## Porquê um novo repositório

- `Valuzy`: boa frente pública (site, marcação, pedido de orçamento, portal), mas sem ligação real ao fluxo operacional e com vários módulos simulados.
- `Valuzy-VLN`: bom domínio de ERP (orçamentos, obras, ordens de trabalho, inventário, email), mas sem autenticação, sem schema versionado e com APIs abertas.
- `Valuzy-ERP`: vazio.

Em vez de remendar duas bases com problemas estruturais diferentes, cria-se uma base limpa e trazem-se, módulo a módulo, apenas as partes que já provaram funcionar.

## Princípio central

Tudo gira à volta da ordem de trabalho:

```
entrada (público / WhatsApp / email / telefone)
  -> lead e conversa
  -> visita técnica
  -> orçamento
  -> aprovação
  -> ordem de trabalho
  -> agendamento e despacho
  -> execução em campo (fotos, horas, materiais, assinatura)
  -> conclusão
  -> fatura
  -> pagamento
  -> seguimento
```

Um módulo só entra no produto se alimentar ou consumir este fluxo.

## O que se aproveita

| Origem | O que passa para cá |
| --- | --- |
| `Valuzy` | Frente pública: site, marcação, pedido de orçamento, portal do cliente, wizard de fatura |
| `Valuzy-VLN` | Domínio de clientes, orçamentos, obras, ordens de trabalho, inventário, fornecedores, email e análise por IA |
| `Diamante` | Padrões de autenticação, migrações SQL, testes e separação de rotas |

O que não passa: chaves em código, `client_id` fixo, chamadas diretas ao Supabase a partir do browser para dados sensíveis, módulos simulados apresentados como reais.

## Como correr

Requisitos: Node 20+ e uma base Postgres (Supabase serve).

```bash
npm install

# API
cp apps/api/.env.example apps/api/.env
# preencher DATABASE_URL, JWT_SECRET e dados de seed
## Em ambiente novo, executar as três migrações com credenciais administrativas.
## No Supabase existente já foram aplicadas em conjunto; não repetir.
## DATABASE_URL da API deve usar valuzy_app, nunca postgres.
# Seed exige uma credencial administrativa temporária.
npm run seed --workspace @valuzy/api

npm run dev:api
npm run dev:web
```

A API fica em `http://localhost:4000` e a web em `http://localhost:5173`, com proxy de `/api`.

## Estado

Fase 0 em curso, ainda não completa.

Implementado no código:

- Estrutura do repositório, configuração por ambiente e script de seed.
- Schema inicial `users` e `audit_log`, com migração versionada.
- Login, logout e sessão em cookie, com perfis de utilizador.
- Esqueleto da API, validação de entrada e tratamento de erros.
- Ecrã de entrada e shell do backoffice.
- Testes unitários de password e de sessão; typecheck e build passam.

Pendente para fechar a Fase 0:

- Permissões efetivas por perfil: `requireRole` existe, mas nenhuma rota o usa e não há testes de autorização.
- Auditoria a escrever em `audit_log`: a tabela existe, mas ainda não há registos.
- Frente pública: existe apenas o backoffice e o ecrã de entrada.
- Validação ponta a ponta contra uma base real: aplicar migração, correr seed e confirmar login/logout.

O plano está em [`docs/`](docs/):

- [`docs/arquitetura.md`](docs/arquitetura.md) — módulos, fronteiras e decisões técnicas
- [`docs/modelo-de-dados.md`](docs/modelo-de-dados.md) — entidades e relações
- [`docs/roadmap.md`](docs/roadmap.md) — fases de implementação

## Regras do projeto

1. Nenhum segredo no repositório. Tudo por variáveis de ambiente.
2. Nenhuma rota sem autenticação, exceto as públicas explicitamente marcadas.
3. Schema só por migrações versionadas, com testes.
4. Nada de módulo simulado com aparência de real: ou funciona, ou está marcado como indisponível.
5. Cada fase termina com testes e com a app a correr ponta a ponta.
6. Base isolada por schema `valuzy_core` no projeto Supabase partilhado com Diamante. A API usa uma role exclusiva sem privilégios sobre tabelas do Diamante. Credenciais e sessões independentes; recursos físicos partilhados.
7. Single-tenant: o sistema serve apenas a Valuzy. Se um dia houver um segundo cliente, a generalização é uma migração planeada, não uma suposição.
