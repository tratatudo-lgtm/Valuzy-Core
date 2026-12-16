# Valuzy Core — instruções de desenvolvimento

- Interface e documentação em português de Portugal.
- Preferir ficheiros de 50 a 200 linhas; limite indicativo de 300 linhas, salvo ficheiros gerados.
- Separar rotas, serviços, repositórios, validações e testes por módulo.
- Qualificar SQL com o schema valuzy_core; nunca alterar objetos do Diamante no schema public.
- Não guardar credenciais, tokens ou dados de clientes no Git.
- Usar a role valuzy_app na API; migrações com acesso administrativo separado.
- Executar typecheck, testes e build antes de promover alterações.
- Não iniciar serviços pagos sem autorização.
- Endereço oficial: https://valuzy.duckdns.org.
- Manter o deployment Docker isolado dos outros serviços Oracle.

- Portal interno em /staff, sem registo público. Apenas proprietário e administradores autorizados criam funcionários.
- Portal de clientes futuro com autenticação, sessões e autorização independentes; não reutilizar sessões de funcionários.
- Recuperação de palavra-passe de funcionários não permite criar contas nem alterar perfis.
