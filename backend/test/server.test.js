const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

// Stub the OpenAI SDK so tests need no network or API key.
const calls = [];
let reply = '';
let failure = null;
class FakeOpenAI {
  constructor() {
    this.chat = {
      completions: {
        create: async (args) => {
          calls.push(args);
          if (failure) throw failure;
          return { choices: [{ message: { content: reply } }] };
        },
      },
    };
  }
}
const originalLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'openai') return { OpenAI: FakeOpenAI };
  return originalLoad.call(this, request, ...rest);
};

const app = require('../server');
console.log = () => {};
console.error = () => {};

let server;
let base;
test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => new Promise((resolve) => server.close(resolve)));

const post = (body) =>
  fetch(`${base}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

test('400 when startup is missing, blank or not a string', async () => {
  const before = calls.length;
  for (const body of [{}, { startup: '   ' }, { startup: 42 }]) {
    const res = await post(body);
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /startup name is required/);
  }
  assert.equal(calls.length, before);
});

test('200 with mocked OpenAI, extracting JSON from wrapped text', async () => {
  failure = null;
  reply = 'Sure:\n{"thesis":{"recommendation":"watch"}}\nDone';
  const res = await post({ startup: '  Acme  ' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { thesis: { recommendation: 'watch' } });
  assert.match(calls.at(-1).messages[0].content, /"Acme"/);
});

test('500 when the reply cannot be parsed', async () => {
  failure = null;
  reply = 'no json';
  const res = await post({ startup: 'BadParse' });
  assert.equal(res.status, 500);
  const body = await res.json();
  assert.equal(body.error, 'Failed to analyze startup');
  assert.match(body.message, /Could not parse JSON/);
});

test('500 when OpenAI throws', async () => {
  failure = new Error('upstream down');
  const res = await post({ startup: 'Down' });
  assert.equal(res.status, 500);
  assert.equal((await res.json()).message, 'upstream down');
  failure = null;
});

test('cache hit avoids a second OpenAI call', async () => {
  failure = null;
  reply = '{"n":1}';
  await post({ startup: 'CacheMe' });
  const count = calls.length;
  reply = '{"n":2}';
  const res = await post({ startup: 'CacheMe' });
  assert.deepEqual(await res.json(), { n: 1 });
  assert.equal(calls.length, count);
});
