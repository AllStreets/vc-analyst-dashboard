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
const { CACHE_TTL_MS, CACHE_MAX_ENTRIES } = require('../services/analysisService');
const { NO_THESIS } = require('../services/analysisSchema');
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

const complete = (oneLiner) =>
  JSON.stringify({
    competitive: { differentiation: 'Faster' },
    market: { tam: '$4.2B' },
    founder: { trackRecord: 'One exit' },
    thesis: { recommendation: 'go', oneLiner },
  });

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
  assert.equal((await res.json()).thesis.recommendation, 'watch');
  assert.match(calls.at(-1).messages[0].content, /"Acme"/);
});

test('500 when the reply cannot be parsed', async () => {
  failure = null;
  for (const [i, bad] of ['no json', '{"market": }'].entries()) {
    reply = bad;
    const res = await post({ startup: `BadParse${i}` });
    assert.equal(res.status, 500);
    const body = await res.json();
    assert.equal(body.error, 'Failed to analyze startup');
    assert.equal(body.message, 'Could not parse JSON response from OpenAI');
  }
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
  reply = complete('first');
  await post({ startup: 'CacheMe' });
  const count = calls.length;
  reply = complete('second');
  const res = await post({ startup: 'CacheMe' });
  assert.equal((await res.json()).thesis.oneLiner, 'first');
  assert.equal(calls.length, count);
});

test('missing sections get fallback values and low confidence', async () => {
  reply = JSON.stringify({
    market: { tam: '$1B' },
    metadata: { confidenceMarket: 'High', confidenceFounder: 'high' },
  });
  const res = await post({ startup: 'Partial' });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.market.tam, '$1B');
  assert.deepEqual(body.competitive, { competitors: [], differentiation: '', marketPositioning: '' });
  assert.deepEqual(body.founder, {
    team: [],
    trackRecord: '',
    trackRecordCounts: {},
    domainExpertise: '',
    founderMarketFit: null,
  });
  assert.deepEqual(body.thesis, {
    recommendation: 'watch',
    confidence: null,
    highlights: [],
    risks: [],
    oneLiner: NO_THESIS,
  });
  assert.deepEqual(body.metadata, {
    confidenceCompetitive: 'low',
    confidenceMarket: 'high',
    confidenceFounder: 'low',
  });
});

test('wrongly typed fields are replaced or dropped', async () => {
  reply = JSON.stringify({
    competitive: { competitors: [null, 'x', { name: 'Rival', threatLevel: '7', marketSize: 99 }] },
    market: { cagr: 12, segments: 'SMB' },
    founder: { team: [{ name: 'Ada', experience: 12, skills: 'code' }], founderMarketFit: 'high' },
    thesis: { recommendation: 'GO', confidence: '80', risks: {} },
  });
  const body = await (await post({ startup: 'Types' })).json();
  assert.equal(body.competitive.competitors.length, 1);
  assert.equal(body.competitive.competitors[0].threatLevel, 7);
  assert.equal(body.competitive.competitors[0].marketSize, null);
  assert.equal(body.market.cagr, '12');
  assert.deepEqual(body.market.segments, []);
  assert.equal(body.founder.team[0].experience, '12');
  assert.deepEqual(body.founder.team[0].skills, []);
  assert.equal(body.founder.founderMarketFit, null);
  assert.equal(body.thesis.recommendation, 'go');
  assert.equal(body.thesis.confidence, 80);
  assert.deepEqual(body.thesis.risks, []);
});

test('500 with a clear error when no section is usable', async () => {
  for (const [i, bad] of ['{"n":1}', '{"market":{},"thesis":"go"}'].entries()) {
    reply = bad;
    const res = await post({ startup: `Empty${i}` });
    assert.equal(res.status, 500);
    assert.match((await res.json()).message, /did not contain any analysis sections/);
  }
});

test('incomplete analyses are not cached', async () => {
  reply = '{"market":{"tam":"$1B"}}';
  await post({ startup: 'Retry' });
  reply = complete('full');
  const res = await post({ startup: 'Retry' });
  assert.equal((await res.json()).thesis.oneLiner, 'full');
});

test('cached analyses expire after the TTL', async (t) => {
  let time = 1_000_000;
  t.mock.method(Date, 'now', () => time);
  reply = complete('old');
  await post({ startup: 'Stale' });
  const count = calls.length;

  time += CACHE_TTL_MS - 1;
  await post({ startup: 'Stale' });
  assert.equal(calls.length, count);

  time += 1;
  reply = complete('new');
  const res = await post({ startup: 'Stale' });
  assert.equal((await res.json()).thesis.oneLiner, 'new');
  assert.equal(calls.length, count + 1);
});

test('the service cache is capped', async () => {
  reply = complete('x');
  await post({ startup: 'Oldest' });
  for (let i = 0; i < CACHE_MAX_ENTRIES; i++) await post({ startup: `Fill${i}` });
  const count = calls.length;
  await post({ startup: 'Oldest' });
  assert.equal(calls.length, count + 1);
});
