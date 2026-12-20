# Validação e evidências

## Verificações locais em 20/12/2026

Node.js 22.14.0, comando `node --test` na raiz. **10 testes passaram, zero falhas.** As fixtures são sintéticas. O executor carrega o JSON, compara o JavaScript e o HTML com os arquivos de referência e executa o corpo do Code com objetos simulados.

| Cenário | Resultado local |
|---|---|
| Estrutura | Quatro nós em sequência, fuso, horário e arquivos conferidos |
| Quatro itens fora de ordem | Um boletim com 4, 3 e 2 nessa ordem |
| Dois itens e data ausente ou inválida | Ambos mantidos, data desconhecida no fim |
| URL repetida com fragmento | Uma ocorrência |
| Título vazio ou endereço inválido | Descartados |
| Feed vazio | Nenhuma saída |
| Histórico | Segunda rodada retorna só o item 1, terceira vazia |
| HTML | Expressões avaliadas em JavaScript, título e URL escapados |
| RSS indisponível | Exceção simulada antes do envio |
| Falha SMTP | Modelo simulado descarta alteração e permite nova tentativa |

As duas simulações verificam também stopWorkflow no JSON. O modelo de persistência é uma hipótese de teste. O motor de expressões, a persistência real e a entrega dependem de validação no n8n.

## Consulta pública

GET com curl seguindo redirecionamentos e leitura dos bytes por System.Xml.XmlDocument com resolução externa desativada. Contagem por nome local item ou entry. A disponibilidade pode variar por rede e horário.

| Feed | HTTP | Resultado |
|---|---|---|
| https://g1.globo.com/rss/g1/tecnologia/ | 200 | RSS válido, 100 itens, padrão |
| https://www.theguardian.com/us/technology/rss | 200 | RSS válido, 36 itens, alternativa em inglês |
| https://rss.uol.com.br/feed/tecnologia.xml | 200 | Erro de codificação na linha 5 na leitura direta |
| https://www.reddit.com/r/technology/top.rss?t=day | 404 | XML com raiz feed e zero entradas |

A versão estável consultada no registro npm foi n8n 2.50.16. Conferência estática no pacote oficial n8n-nodes-base 2.50.15 indicado por essa versão, incluindo Schedule Trigger 1.2, RSS Read 1.2, Code 2 e Send Email 2.1. Docker indisponível no ambiente. Nenhuma instância foi executada, nenhum SMTP foi usado e não há comprovação de entrega.

## Roteiro de demonstração pendente

Em uma cópia de teste com destinatário autorizado, siga [CONFIGURACAO.md](CONFIGURACAO.md). Guarde capturas reais em docs/evidencias/ com os nomes abaixo. A pasta é ignorada pelo Git por privacidade. Oculte endereços, dados de conta e credenciais antes da entrega acadêmica.

1. **01-fluxo** — editor inteiro mostrando os quatro nós conectados.
2. **02-agenda** — intervalo, hora e minuto, com captura adicional do fuso em Settings.
3. **03-rss** — painel Output em JSON com título, link e data real.
4. **04-code** — um item contendo articles com até três matérias.
5. **05-execucao** — Executions com sucesso, horário e passagem por Send Email.
6. **06-email** — caixa de entrada com assunto, data, fonte e títulos. Abra os links e confira os destinos.
7. **07-historico** — compare as URLs de duas execuções automáticas publicadas do mesmo workflow. Se necessário ajuste temporariamente o horário e republique. Registre os dois IDs e as saídas sem interseção. Se todos os itens já foram enviados, confira que o envio foi pulado. Restaure 09h e publique novamente.

Para testar erros em uma cópia isolada, use um domínio .invalid no RSS e confira a interrupção antes de Code. Restaure a fonte e configure uma credencial de teste com host .invalid e dados fictícios. Verifique falha em Send Email. Após corrigir o SMTP, com autorização, confira na próxima execução automática se os itens ainda elegíveis voltam a ser selecionados. Despublique a cópia ao terminar.

O recurso experimental $getWorkflowStaticData('global') depende de execução publicada por gatilho e conclusão bem-sucedida. Testes manuais não demonstram persistência. Evite execuções sobrepostas e alta frequência. Não há garantia de entrega única.
