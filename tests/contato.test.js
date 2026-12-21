const test = require('node:test');
const assert = require('node:assert/strict');
const { nodes, connections } = require('../workflows/at06-contato.json');
const node = type => nodes.find(n => n.type === 'n8n-nodes-base.' + type);
const run = new Function('$input', node('code').parameters.jsCode);
const processar = body => run({ first: () => ({ json: { body } }) });
const contato = {
  nome: ' Ana   Lima ', email: ' ANA@Example.org ',
  assunto: ' Plano\r\nComercial ', mensagem: ' Olá\r\nmundo! '
};

test('AT06 normaliza somente os campos esperados', () => {
  assert.deepEqual(processar({ ...contato, toEmail: 'outro@example.org' }), [{
    json: {
      nome: 'Ana Lima', email: 'ana@example.org',
      assunto: 'Plano Comercial', mensagem: 'Olá\nmundo!'
    }
  }]);
});

test('AT06 interrompe contatos incompletos ou malformados', () => {
  for (const key of Object.keys(contato)) {
    for (const value of [undefined, null, '  ', 42, [], {}]) {
      assert.deepEqual(processar({ ...contato, [key]: value }), []);
    }
  }
  for (const email of ['a@', 'a b@example.org', 'x@@example.org', 'a@b..org']) {
    assert.deepEqual(processar({ ...contato, email }), []);
  }
  for (const body of [null, undefined, []]) assert.deepEqual(processar(body), []);
});

test('AT06 mantém POST imediato e liga as saídas do IF aos destinos corretos', () => {
  const hook = node('webhook').parameters;
  assert.equal(hook.httpMethod, 'POST');
  assert.equal(hook.path, 'contato-site');
  assert.equal(hook.responseMode, 'onReceived');
  assert.equal(hook.options.responseCode.values.responseCode, 200);
  const branch = node('if');
  const rules = branch.parameters.conditions;
  assert.equal(rules.options.caseSensitive, false);
  assert.equal(rules.combinator, 'or');
  assert.deepEqual(rules.conditions.map(c => c.rightValue), ['Comercial', 'Urgente']);
  for (const c of rules.conditions) {
    assert.equal(c.leftValue, '={{ $json.assunto }}');
    assert.equal(c.operator.operation, 'contains');
  }
  assert.deepEqual(connections[branch.name].main.map(edges => edges.map(e => e.node)),
    [[node('emailSend').name], [node('dataTable').name]]);
});
