# Configuração

## Ambiente

Escolha apenas uma instância publicada para evitar envios paralelos.

- **Cloud** — entre no n8n Cloud e crie um workflow vazio. A versão é gerenciada pelo serviço.
- **Local** — instale o Docker com Compose v2. Na pasta do compose.yaml, rode `docker compose config` e `docker compose up -d`. Abra http://localhost:5678 e crie a conta proprietária. O Compose fixa n8n 2.50.16 e mantém SQLite e chave de criptografia no volume n8n_data. Proteja o volume e seus backups. Evite a opção -v ao encerrar o Compose, pois ela apaga o volume.

## Importação e envio

1. No menu ⋯ do editor, escolha Import from File e selecione workflows/tech-news.json. Salve sem publicar.
2. Em Settings, confira America/Fortaleza. No Schedule Trigger, confira Days, intervalo 1, hora 9 e minuto 0. Para mudar, edite esses campos e publique novamente. Mantenha a instância em execução.
3. Execute o RSS Read e depois Code com Execute step. Confira articles, source e processed. Sem itens inéditos o Code devolve uma lista vazia e Send Email não executa.
4. Abra Send Email e selecione Create new credential para SMTP. Use os dados do provedor. Para Gmail, habilite a verificação em duas etapas e gere uma [senha de aplicativo](https://support.google.com/accounts/answer/185833?hl=pt-BR) se a conta permitir. Use smtp.gmail.com, porta 465, SSL/TLS ligado, usuário igual ao endereço completo e essa senha apenas na credencial. Se a opção estiver bloqueada, use um provedor SMTP autorizado. Mantenha a validação de certificado ativa.
5. Em From Email informe a conta autenticada ou alias autorizado. Em To Email use uma caixa autorizada. Mantenha HTML e On Error em Stop Workflow. Nunca inclua segredos em código, capturas ou exportações. Não substitua o JSON de distribuição por uma exportação pessoal.
6. Com autorização, clique em Execute Workflow para demonstrar o envio imediato. Confira a caixa de entrada. Salve e use Publish para o agendamento. A primeira execução automática pode repetir a demonstração manual. Despublique para interromper o agendamento.

## Trocar a fonte

Altere url no RSS Read e source no Code. Para manter os arquivos sincronizados, edite scripts/gerar.js e scripts/processar-noticias.js, regenere o JSON e rode os testes. Confira o XML e a saída real antes de publicar. Consulte as alternativas no [relatório](VALIDACAO.md).

Referências do n8n para [agendamento](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.scheduletrigger/), [SMTP](https://docs.n8n.io/integrations/builtin/credentials/sendemail/) e [dados estáticos](https://docs.n8n.io/code/cookbook/builtin/get-workflow-static-data/).
