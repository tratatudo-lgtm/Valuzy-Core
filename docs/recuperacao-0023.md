# Publicação e recuperação após a 0023

## Antes da publicação

1. Confirmar qual é a última migração aplicada, a revisão exata da imagem pretendida e a configuração do [arquivo Sage](sage-arquivo-privado.md). A API desta revisão precisa da 0024. A 0023 é incompatível com a API anterior de Ordens. Se a base já tem a 0023, não a repetir.
2. Numa janela autorizada, bloquear o acesso na entrada e parar a API antiga e os outros escritores de Valuzy. Manter o bloqueio até à validação final. Não substituir as políticas por permissões mais amplas nem iniciar uma API antiga, mesmo em modo de leitura.
3. Registar o ponto de recuperação antes de alterar a base e verificar que o restauro é possível num destino separado. Usar cópia protegida, acesso de administração e a política de retenção do operador. A base partilhada pode conter outros serviços: não escrever no esquema `public`, não restaurar sobre o projeto partilhado e não desligar a instância partilhada.
4. Aplicar as migrações em falta, pela ordem 0023 e 0024. Confirmar a transferência exata dos montantes e linhas, a preservação dos registos, versões e auditoria e a ausência de acesso comercial pelo Técnico. Guardar um ponto de recuperação consistente depois da migração, antes de permitir novas escritas. Testar a nova API em acesso privado com perfis autorizados. Reabrir só quando os testes de dados e de acesso passarem.

## Se falhar após a 0023 ter sido confirmada

- **Falha apenas na aplicação/configuração:** manter a entrada fechada e conservar a base. Corrigir para a frente, completar a 0024 se faltar e iniciar uma imagem validada para 0024. Uma resposta positiva de `/api/health` só confirma a ligação à base; não basta para reabrir. Validar lista e detalhe com Técnico (ordem própria sem metadados comerciais, sem ordens de terceiros), consulta de Gestão (valores completos), visitas, atribuição e Sage para Programador.
- **Base indisponível ou dados inconsistentes:** manter o tráfego e escritas bloqueados. Reter o destino original e restaurar o ponto mais recente consistente num destino isolado, com as roles e dependências necessárias. Preferir o ponto pós-0023 que contenha todas as escritas confirmadas. Aplicar 0024 se faltar. Comparar registos e sequências, chaves, vendas, visitas e auditoria; validar permissões efetivas e a nova API antes de sequer considerar a troca de destino.
- **Só existe uma cópia anterior à 0023 ou há escritas posteriores ao ponto de restauro:** nunca usar a cópia antiga para servir utilizadores. Recuperar as escritas posteriores com o mecanismo disponível (por exemplo, recuperação para um ponto no tempo, se configurada) e confirmar a reconciliação. Aplicar 0023 e 0024 ainda em isolamento e repetir as verificações. Sem confirmação de integridade e preservação das escritas, não reabrir; escalar ao responsável. Não prometer perda zero com uma cópia desatualizada.
- **Só depois de os testes passarem:** religar o serviço à base recuperada e manter o destino anterior fora do tráfego. Confirmar o mesmo ponto de acesso e a versão em execução. Qualquer passagem por produção requer autorização própria.

## Ensaio descartável

Com os executáveis da mesma versão de PostgreSQL disponíveis (opcionalmente `PG_BINDIR`), correr `bash supabase/tests/rehearse-0023.sh` como utilizador local sem privilégios. O script cria o seu próprio cluster temporário por socket Unix, sem TCP e sem aceder a contas ligadas. Cria uma ordem e uma visita fictícias em 0022, confirma a transferência e a auditoria em 0023, grava uma ficha depois do commit e faz uma cópia completa do esquema. Simula uma paragem abrupta, confirma indisponibilidade, restaura para outra base e aplica 0024 antes das verificações finais. Compara os registos e sequências e testa Técnico e Gestão. Não serve uma API antiga em nenhuma fase.

O ensaio valida este cenário controlado, não o fornecedor de backups, recuperação para um ponto no tempo ou permissões na infraestrutura real. Não usa nem altera Oracle, Supabase de produção ou outros serviços.
