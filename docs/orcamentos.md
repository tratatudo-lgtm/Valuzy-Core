# Orçamentos (TRA-20)

1. Abrir o pedido em **Preparar orçamento**. As visitas concluídas aparecem como contexto interno; uma visita não é obrigatória.
2. Adicionar materiais, serviços, mão de obra ou deslocações. O inventário fornece referência, descrição e unidade. O custo unitário é de introdução obrigatória porque o inventário atual não guarda um custo unitário validado: o PCM e o PCU importados são totais de existências. Guardar o orçamento não mexe no stock.
3. Calcular e guardar a versão. Com custo de 8 €, margem de 20% dá 10 € antes de descontos e IVA; acréscimo de 20% dá 9,60 €. O backend arredonda a cêntimos, linha a linha, aplica o desconto antes de IVA e calcula a margem efetiva (`(base sem IVA após descontos − custo) / base sem IVA após descontos`). Com base zero não há percentagem aplicável.
4. Indicar validade e confirmar a identificação da empresa nas configurações antes de fechar a versão. **Imprimir ou guardar PDF para o cliente** abre a impressão do navegador. Escolher **Guardar como PDF**. A impressão inclui só os campos comerciais; observações internas, custos, margens e comprovativos não são impressos. O ficheiro não é automaticamente enviado ao cliente.
5. Após enviar pelos meios habituais, selecionar **Registar envio já efetuado**. Registar a resposta do cliente na versão atual e enviada, dentro da validade. São registados data da resposta, canal, referência do comprovativo, data de registo e utilizador responsável. O dia de validade é inclusivo e segue a hora de Portugal continental.

## Histórico e permissões

Cada edição gera uma nova versão, sem sobrescrever a anterior. Versões antigas sem decisão ficam substituídas. Decisões anteriores mantêm-se visíveis; depois da aprovação não se pode rever o orçamento. A criação, revisão, marcação de envio e decisão têm um evento de auditoria com a revisão. O histórico já existente não é reescrito. O envio usa a permissão **Editar** e a decisão usa **Aprovar**; o acesso continua a exigir visualizar Pedidos e Orçamentos.

Aplicar `supabase/migrations/0018_quote_lifecycle.sql` numa base de validação antes da API nova. Em bases de teste, executar `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/quote_lifecycle.sql`. A migração atua apenas em `valuzy_core`. Os rascunhos antigos sem data de validade precisam de uma nova versão para registar o envio. Manter deploy na Oracle separado até validar a recuperação das imagens Docker anteriores.

## Contrato para a futura ordem de trabalho

`readApprovedWorkOrderSource` é um leitor interno. Devolve a revisão imutável aprovada, a versão original do pedido, referências de cliente/local, data de aprovação e as linhas operacionais. Não cria ordens nem tem rota pública. O PostgreSQL já garante uma única aprovação por pedido e uma única linha por par `(request_id, revision)`.

A futura operação deve autorizar `work_orders.create` no servidor e usar o mesmo actor e transação para ler a aprovação e criar a ordem. Na tabela futura, guardar o par de origem com chave externa para `quote_versions(request_id, revision)` e restrição **UNIQUE** sobre esse par. Uma tentativa concorrente ou repetida insere com `ON CONFLICT` sobre a chave de origem e recupera a ordem existente, sem criar outra. Não usar uma verificação prévia isolada como controlo de duplicação.

## Preparação da aprovação direta pelo cliente

Não há rota pública, convite ou token ativo nesta versão. A entrega futura deve usar uma autorização separada da sessão dos funcionários, limitada à revisão enviada e ao cliente. Guardar só o resumo de um token aleatório de 256 bits, com prazo de expiração curto, nunca superior ao fim da validade do orçamento. Exigir confirmação explícita via `POST`: abrir uma ligação, incluindo a abertura automática por um leitor de email, nunca regista uma decisão. Na mesma transação, voltar a verificar a revisão atual e validade, registar a decisão e consumir a autorização uma única vez. Revogar após substituição, cancelamento, alteração do pedido ou decisão interna. Aplicar limites de tentativas, não guardar o token em logs e devolver apenas os campos comerciais ao cliente. A transição não deve aceitar um identificador de funcionário ou usar a sessão interna como substituto da autorização do cliente.
