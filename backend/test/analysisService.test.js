const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

// Replace the OpenAI SDK with a stub so tests need no network, key or install.
const calls = [];
let reply = '';
class FakeOpenAI {
  constructor() {
    this.chat = {
      completions: {
        create: async (args) => {
          calls.push(args);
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

const { analyzeStartup } = require('../services/analysisService');
const quiet = () => {
  console.log = () => {};
  console.error = () => {};
};
quiet();

test('extracts JSON from a wrapped model reply', async () => {
  reply = 'Here you go:\n{"thesis":{"recommendation":"go"}}\nThanks';
  const result = await analyzeStartup('Acme');
  assert.equal(result.thesis.recommendation, 'go');
  assert.match(calls.at(-1).messages[0].content, /"Acme"/);
});

test('caches results per startup name', async () => {
  reply = '{"n":1}';
  const before = calls.length;
  await analyzeStartup('CacheCo');
  reply = '{"n":2}';
  const again = await analyzeStartup('CacheCo');
  assert.equal(again.n, 1);
  assert.equal(calls.length, before + 1);
});

test('rejects when the reply has no JSON', async () => {
  reply = 'no json here';
  await assert.rejects(analyzeStartup('NoJson'), /Could not parse JSON/);
});
