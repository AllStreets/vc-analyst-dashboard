// Run with: node --test frontend/src/utils/marketValue.test.js
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseMarketValue, formatMarketValue } from './marketValue.js'

test('parses billions to $M', () => {
  assert.equal(parseMarketValue('$4.2B'), 4200)
  assert.equal(parseMarketValue('$1.1B'), 1100)
  assert.equal(parseMarketValue('2 billion'), 2000)
})

test('parses millions to $M', () => {
  assert.equal(parseMarketValue('$120M'), 120)
  assert.equal(parseMarketValue('$0.5M'), 0.5)
  assert.equal(parseMarketValue('$1,200M'), 1200)
})

test('parses trillions to $M', () => {
  assert.equal(parseMarketValue('$1.5T'), 1500000)
  assert.equal(parseMarketValue('$2t'), 2000000)
})

test('bare numbers are treated as $M', () => {
  assert.equal(parseMarketValue('85'), 85)
  assert.equal(parseMarketValue(85), 85)
})

test('malformed values give null', () => {
  for (const bad of ['', 'N/A', 'abc', '$B', '$4.2X', '4.2B5', '-$3B', null, undefined, {}, NaN]) {
    assert.equal(parseMarketValue(bad), null, String(bad))
  }
})

test('formats labels with a single $ and unit', () => {
  assert.equal(formatMarketValue(4200), '$4.2B')
  assert.equal(formatMarketValue(1100), '$1.1B')
  assert.equal(formatMarketValue(120), '$120M')
  assert.equal(formatMarketValue(1500000), '$1.5T')
  assert.equal(formatMarketValue(null), 'N/A')
})

test('labels never double the $ or add stray units', () => {
  for (const raw of ['$4.2B', '$1.1B', '$120M', '$1.5T']) {
    const label = formatMarketValue(parseMarketValue(raw))
    assert.equal(label, raw)
    assert.doesNotMatch(label, /\$\$|[A-Z]{2}/)
  }
})
