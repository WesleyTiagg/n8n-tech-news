const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const w = require('../workflows/tech-news.json');
const [schedule,rss,code,email] = w.nodes;
const run = new Function('$input','$getWorkflowStaticData','$now',code.parameters.jsCode);
// Fixtures sintéticas, sem requisições externas.
const fixture = n => ({title:' Item '+n,link:'https://example.org/'+n,pubDate:'2025-01-0'+n});
const data = [1,4,2,3].map(fixture);
function processFeed(rows,state={}) {
  return run({all:()=>rows.map(json=>({json}))},scope=>{
    assert.equal(scope,'global');
    return state;
  },{toFormat:()=> '01/01/2025'});
}
test('JSON, conexões e referências',()=>{
  assert.deepEqual(w.nodes.map(n=>n.name),['Schedule Trigger','RSS Read','Code','Send Email']);
  assert.equal(Object.keys(w.connections).length,3);
  w.nodes.slice(1).forEach((n,i)=>assert.deepEqual(w.connections[w.nodes[i].name].main,[[{node:n.name,type:'main',index:0}]]));
  assert.equal(w.settings.timezone,'America/Fortaleza');
  assert.deepEqual(schedule.parameters.rule.interval,[{field:'days',daysInterval:1,triggerAtHour:9,triggerAtMinute:0}]);
  const read = path=>fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n').trim();
  assert.equal(code.parameters.jsCode,read('scripts/processar-noticias.js'));
  assert.equal(email.parameters.html,'='+read('templates/boletim.html'));
  assert.ok(w.nodes.every(n=>!n.credentials && !n.continueOnFail && !n.alwaysOutputData));
});
test('mais de três fora de ordem, um boletim',()=>{
  const result=processFeed(data);
  assert.equal(result.length,1);
  assert.deepEqual(result[0].json.articles.map(a=>a.title),['Item 4','Item 3','Item 2']);
});
test('menos de três e datas inválidas ou ausentes',()=>{
  for(const pubDate of [undefined,'erro']){
    const articles=processFeed([{...fixture(2),pubDate},fixture(1)])[0].json.articles;
    assert.equal(articles.length,2);
    assert.equal(articles[1].publishedAt,null);
  }
});
test('duplicatas por URL',()=>assert.equal(processFeed([fixture(1),{...fixture(1),link:'https://EXAMPLE.org/1/#x'}])[0].json.articles.length,1));
test('inválidos',()=>assert.deepEqual(processFeed([{...fixture(1),title:' '},...['javascript:x','https://','https://a b.com',null].map(link=>({title:'x',link}))]),[]));
test('vazio',()=>assert.deepEqual(processFeed([]),[]));
test('histórico e notícia restante',()=>{
  const state={};
  processFeed(data,state);
  assert.deepEqual(processFeed(data,state)[0].json.articles.map(a=>a.title),['Item 1']);
  assert.deepEqual(processFeed(data,state),[]);
});
test('expressões HTML em JS e escape',()=>{
  const json=processFeed([{title:'<x>',link:'https://example.org/?a=1&b=2'}])[0].json;
  const html=email.parameters.html.replace(/{{(.*?)}}/g,(_,expr)=>new Function('$json','return '+expr)(json));
  assert.ok(html.includes('href="https://example.org/?a=1&amp;b=2">&lt;x&gt;</a>'));
});
// Modelo do commit após sucesso, não executa o motor n8n.
function simulate(state,read,send){
  const draft=structuredClone(state);
  for(const item of processFeed(read(),draft)) send(item);
  Object.assign(state,draft);
}
test('RSS indisponível',()=>{
  assert.equal(rss.onError,'stopWorkflow');
  assert.throws(()=>simulate({},()=>{throw Error('RSS')},assert.fail),/RSS/);
});
test('SMTP falha e permite nova tentativa',()=>{
  assert.equal(email.onError,'stopWorkflow');
  const state={};
  assert.throws(()=>simulate(state,()=>data,()=>{throw Error('SMTP')}),/SMTP/);
  assert.deepEqual(state,{});
  assert.equal(processFeed(data,state).length,1);
});
