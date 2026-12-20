// Corpo do nó Code. O n8n fornece $input, $now e $getWorkflowStaticData.
const state = $getWorkflowStaticData('global');
const seen = new Set(state.sent || []);
const news = [];
const clean = value => typeof value === 'string' ? value.trim() : '';
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Aceita domínios públicos HTTP(S) sem credenciais. Mantém a consulta original.
const pattern = /^(https?):\/\/((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})([/?#][^\s<>"\\\x00-\x1f]*)?$/i;
for (const {json} of $input.all()) {
  const title = clean(json.title).replace(/\s+/g, ' ');
  const link = clean(json.link);
  const match = link.match(pattern);
  if (!title || !match) continue;
  const key = match[1].toLowerCase() + '://' + match[2].toLowerCase()
    + (match[3] || '').split('#')[0].replace(/\/$/, '');
  const date = [json.isoDate, json.pubDate, json.published, json.date]
    .map(value => Date.parse(clean(value))).find(Number.isFinite);
  news.push({key, date: date ?? -Infinity, json, title, link});
}

// A primeira ocorrência após ordenar é a mais recente. Datas inválidas ficam no fim.
news.sort((a, b) => b.date - a.date);
const articles = [];
for (const item of news) {
  if (seen.has(item.key)) continue;
  seen.add(item.key);
  const {title, link, pubDate, isoDate, published, date} = item.json;
  articles.push({
    original: {title, link, pubDate, isoDate, published, date},
    title: escape(item.title), link: escape(item.link),
    publishedAt: Number.isFinite(item.date) ? new Date(item.date).toISOString() : null
  });
  if (articles.length === 3) break;
}
if (!articles.length) return [];
// O n8n persiste a alteração após sucesso da execução automática.
state.sent = [...seen];
return [{json: {source: 'g1 Tecnologia', processed: $now.toFormat('dd/MM/yyyy'), articles}}];
