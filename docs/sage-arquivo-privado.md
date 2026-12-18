# Arquivo Sage: fonte privada

O arquivo histórico continua reservado ao perfil **Programador**. O servidor lê `records.gz` e, para o cabeçalho e os totais, `report.json`, na montagem privada já prevista para a API em `compose.domain.yaml`. O frontend, a imagem da API e o repositório não precisam dos ficheiros. A resposta da API não deve ser guardada em cache.

Para uma futura publicação autorizada:

1. No anfitrião, usar a pasta privada já montada (`${HOME}/.config/valuzy-core/sage`), sem a copiar para a árvore de trabalho. Confirmar a propriedade e limitar a leitura ao operador e ao grupo da API (`SAGE_ARCHIVE_GID`); usar diretório `0750` e ficheiros `0640`, sem acesso para outros utilizadores do anfitrião. Manter a montagem do contentor só de leitura.
2. Preparar `report.json` a partir do relatório original por uma via privada, sem colar valores em Git, pedidos de revisão, comandos no histórico ou logs. Usar o formato abaixo, que contém apenas dados fictícios. Os valores são cêntimos inteiros; a data usa `AAAA-MM-DD`. Instalar por substituição atómica pelo operador e confirmar que a API lê com o grupo atribuído.
3. Verificar em acesso privado: Programador consulta a data, as linhas e os totais de Inventário; os restantes perfis não obtêm linhas nem totais. Sem `report.json`, a pesquisa de linhas continua disponível e o ecrã informa que os totais estão indisponíveis; um ficheiro inválido bloqueia a consulta com uma mensagem genérica. Se a instalação do arquivo fizer parte da publicação, a falta de data ou totais deve impedir o fecho dessa validação.

```json
{
  "date": "2000-01-02",
  "inventory": {
    "pcmCents": 119,
    "pcuCents": 121,
    "pcmDifferenceCents": 1,
    "pcuDifferenceCents": 2
  }
}
```

`SAGE_ARCHIVE_DIR` permite indicar um diretório alternativo nos testes locais. Em execução normal usa-se `/run/valuzy-sage` a partir da montagem da API. A preparação do código não instala nenhum ficheiro no anfitrião. Alterações ao histórico Git, à visibilidade do repositório ou a artefactos anteriormente servidos não fazem parte deste procedimento.
