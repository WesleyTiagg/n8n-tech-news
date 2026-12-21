# Tech News — Boletim Automatizado

IFPI · Automação Web e Python · Prof. Maykol Sampaio  
AT05 · Unidade III · [Atividade Prática 01 — Polling](https://maykolsampaio.github.io/cursos-maykol/cursos/automacao-web-python/unidade-3/atividade-1/)

Todos os dias às 09h de Fortaleza, o n8n consulta o g1 Tecnologia. Havendo novidades, envia por SMTP um único boletim HTML com até três títulos clicáveis, fonte e data de processamento.

```mermaid
flowchart LR
  A[Schedule Trigger] --> B[RSS Read] --> C[Code] --> D[Send Email]
```

| Requisito | Nó | Implementação |
|---|---|---|
| R1 | Schedule Trigger | Intervalo diário, 09h00, America/Fortaleza |
| R2 | RSS Read | Lê XML público e mantém os campos do feed |
| R3 | Code | JavaScript em Run Once for All Items, ordenação, histórico global por URL e limite de três |
| R4 | Send Email | Percorre $json.articles e usa a.title e a.link em uma expressão HTML |

O diagrama oficial admite Limit ou Code, embora a lista técnica mencione Limit. Aqui o Code aplica o limite depois de excluir repetições e consolida os itens para enviar uma mensagem. Se a avaliação exigir literalmente o nó Limit, há uma divergência com a arquitetura solicitada.

## Como executar

No n8n Cloud, crie um workflow e use **⋯ → Import from File** com [tech-news.json](workflows/tech-news.json). Para execução local com Docker Compose, abra o terminal na raiz deste repositório e execute

```sh
docker compose up -d
docker compose logs -f n8n
```

Acesse http://localhost:5678 e faça a mesma importação. Use Ctrl+C para sair dos logs e `docker compose down` para parar mantendo o volume.

1. Em Send Email, crie uma credencial SMTP e substitua os dois endereços .invalid. Para Gmail, use smtp.gmail.com, porta 465, SSL/TLS, e-mail completo e senha de aplicativo quando disponível.
2. Confira o fuso em Settings. Ajuste a hora e o minuto no Schedule Trigger se necessário.
3. Execute até Code para inspecionar a saída. **Execute Workflow pode enviar e-mail real.** Use apenas com autorização. Publique para habilitar o agendamento e verificar o histórico.

Veja [configuração detalhada](docs/CONFIGURACAO.md) e [testes e evidências](docs/VALIDACAO.md).

## Manutenção e limites

Com Node.js 22, execute `node --test`. Após editar scripts/processar-noticias.js ou templates/boletim.html, rode `node scripts/gerar.js`, repita os testes e confira o JSON antes de importar. O gerador sobrescreve o arquivo de distribuição sem credenciais.

A seleção considera todo o feed. Mesmo com o mesmo XML, a próxima execução pode trazer matérias mais antigas ainda inéditas. Datas ausentes ou inválidas ficam no fim, na ordem do feed. O campo original preserva os dados recebidos nos itens selecionados. Os campos de exibição têm escape HTML.

A chave ignora fragmentos, caixa do domínio e barra final, mas preserva consultas. URLs diferentes podem representar a mesma matéria. O filtro aceita domínios ASCII HTTP(S) sem porta explícita. O histórico cresce sem expiração e pertence ao workflow. Reimportação em outro fluxo, concorrência ou perda de conexão após aceitação SMTP podem causar repetição. A aceitação pelo servidor não comprova entrega na caixa de entrada.

## Commits sugeridos

- `feat: criar boletim diário com histórico por URL e envio SMTP`
- `test: validar seleção de notícias e contrato do workflow`
- `docs: orientar instalação e coleta de evidências da AT05`

## AT06 — Webhook Contato

Na [Atividade Prática 02 da Unidade III](https://maykolsampaio.github.io/cursos-maykol/cursos/automacao-web-python/unidade-3/atividade-1/), o objetivo é receber contatos do site, confirmar o recebimento imediatamente e separar os alertas prioritários da fila comum. O [workflow AT06](workflows/at06-contato.json) funciona independentemente do agendamento da AT05.

```mermaid
flowchart LR
  W[Webhook POST contato-site] --> C[Code · Validar contato]
  W -.-> R[HTTP 200 imediato]
  C -->|Válido| I{IF · Prioritário?}
  C -.->|Inválido| X[Fim sem itens]
  I -->|Sim| E[Send Email · Enviar alerta]
  I -->|Não| T[Data Table · Fila padrão]
```

### Como funciona

1. **Webhook** recebe o POST e responde antes da validação. **HTTP 200 confirma apenas o recebimento.**
2. **Code** exige quatro textos não vazios e verifica o formato básico do e-mail. Remove espaços nas pontas, compacta espaços no nome e no assunto, converte o e-mail para minúsculas e uniformiza as quebras de linha da mensagem. Ignora campos extras e retorna zero itens para entradas inválidas.
3. **IF** procura as sequências Comercial ou Urgente em qualquer posição do assunto, sem diferenciar maiúsculas de minúsculas.
4. **Send Email** envia os quatro campos em texto simples ao destinatário fixo. O endereço do visitante aparece no corpo.
5. **Data Table** insere cada contato comum em uma nova linha, mapeando os campos pelo nome.

### Configuração e execução

1. Abra a mesma instância da AT05. Se estiver parada, use o inicializador local existente ou o Compose descrito acima, conforme sua instalação.
2. No projeto do workflow, abra **Data tables** e crie `fila_atendimento` com quatro colunas do tipo **String** chamadas `nome`, `email`, `assunto` e `mensagem`. O nó procura a tabela pelo nome.
3. Crie um workflow separado e use **⋯ → Import from File** com [at06-contato.json](workflows/at06-contato.json). Em **Enviar alerta**, selecione a credencial SMTP já usada pela AT05 e substitua os dois endereços `.invalid` pelo remetente autorizado e pelo destinatário da equipe. O JSON não contém senhas.
4. Salve e, no Webhook, clique em **Listen for test event** antes de cada teste. Use a Test URL exibida. Para uso contínuo, publique o workflow e troque `/webhook-test/contato-site` por `/webhook/contato-site`.
5. Confira o caminho percorrido em **Executions** e a linha em **Data tables**. Para testar o outro ramo, altere o assunto para `Dúvida Comercial` ou `Pedido urgente`. **Esse teste dispara e-mail real se o SMTP estiver configurado.**

### Exemplo de requisição

```json
{
  "nome": "Ana Lima",
  "email": "ana@example.org",
  "assunto": "Suporte",
  "mensagem": "Como atualizo meu cadastro?"
}
```

No PowerShell, use cURL com o corpo pela entrada padrão.

```powershell
'{"nome":"Ana Lima","email":"ana@example.org","assunto":"Suporte","mensagem":"Como atualizo meu cadastro?"}' | curl.exe -i -X POST "http://localhost:5678/webhook-test/contato-site" -H "Content-Type: application/json" --data-binary "@-"
```

### Resultados e limites

Na raiz do repositório, `node --test` passou nos 13 testes, incluindo três da AT06 sobre normalização, rejeição de entradas e configuração dos nós. A suíte não aciona serviços.

Em um teste separado, o n8n 2.50.16 executou o fluxo publicado em uma instância local isolada. Os oito POSTs receberam HTTP 200. O histórico de execução e os destinos mostraram os seguintes resultados.

| Entrada | POSTs | Resultado |
|---|---:|---|
| Suporte | 1 | Uma linha na fila com nome e e-mail normalizados |
| Omissão de um campo obrigatório por vez | 4 | Todos pararam no Code |
| E-mail inválido com assunto Urgente | 1 | Parou no Code |
| Plano COMERCIAL e Caso urgente | 2 | Dois alertas recebidos pelo SMTP de teste local, sem novas linhas |

A entrega em caixa postal real e a credencial SMTP da AT05 ficam pendentes de validação no ambiente de destino. Falhas posteriores ao HTTP 200 devem ser consultadas em **Executions**. A validação não comprova que a caixa postal existe. A busca por trecho também classifica “não urgente” como prioritário. O endpoint não exige autenticação e cada reenvio válido gera uma nova ação.
