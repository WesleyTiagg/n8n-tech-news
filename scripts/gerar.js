const fs = require('node:fs');
const read = path => fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n').trim();
const nodes = [];
const connections = {};
function add(name, type, typeVersion, parameters) {
  const i = nodes.length;
  if (i) connections[nodes[i-1].name] = {main:[[{node:name,type:'main',index:0}]]};
  nodes.push({id:'cc520951-370b-410d-bb68-ae26341cb01'+i,name,type:'n8n-nodes-base.'+type,
    typeVersion,position:[i*260,0],parameters,onError:'stopWorkflow'});
}
add('Schedule Trigger','scheduleTrigger',1.2,{rule:{interval:[{field:'days',daysInterval:1,triggerAtHour:9,triggerAtMinute:0}]}});
add('RSS Read','rssFeedRead',1.2,{url:'https://g1.globo.com/rss/g1/tecnologia/',options:{}});
add('Code','code',2,{mode:'runOnceForAllItems',language:'javaScript',jsCode:read('scripts/processar-noticias.js')});
add('Send Email','emailSend',2.1,{operation:'send',fromEmail:'remetente@example.invalid',
  toEmail:'destinatario@example.invalid',subject:'=Tech News — {{ $json.processed }}',
  emailFormat:'html',html:'='+read('templates/boletim.html'),options:{appendAttribution:false}});
const workflow = {name:'Tech News — Boletim Automatizado',active:false,nodes,connections,
  settings:{timezone:'America/Fortaleza',executionOrder:'v1'}};
fs.mkdirSync('workflows',{recursive:true});
fs.writeFileSync('workflows/tech-news.json',JSON.stringify(workflow,null,2)+'\n');
