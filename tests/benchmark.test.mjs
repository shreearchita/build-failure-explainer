import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixtures } from './fixtures.mjs';
import { prepareLog, readLog } from '../input.mjs';
import { diagnose } from '../diagnosis.mjs';

test('score each synthetic log once and verify evidence and input parity', async () => {
  const categories = ['compile', 'test', 'dependency', 'config', 'infra', 'timeout', 'unknown'];
  const scores = Object.fromEntries(categories.map(category => [category, 0]));
  const misses = [];
  let citations = 0;
  assert.equal(fixtures.length, 35);
  assert.equal(new Set(fixtures.map(([id]) => id)).size, 35);
  for (const category of categories) {
    assert.equal(fixtures.filter(row => row[1] === category).length, 5);
  }

  for (const [id, expected, supporting, notes, raw] of fixtures) {
    const result = diagnose(prepareLog(raw));
    assert.deepEqual(diagnose(await readLog(new Blob([raw]))), result, id);
    assert.ok(categories.includes(result.category), id);
    assert.ok(['high', 'medium', 'low'].includes(result.confidence), id);
    assert.ok(result.cause && result.fix && result.evidence.length, id);
    const reference = raw.replace('192.0.2.7', '[REDACTED]').split(/\r\n|\r|\n/);
    for (const { number, text } of result.evidence) {
      assert.equal(text, reference[number - 1], id);
      citations++;
    }
    if (result.category === expected) {
      scores[expected]++;
      assert.deepEqual(result.evidence.map(line => line.number), supporting, id);
    } else {
      misses.push(id + ' ' + expected + ' → ' + result.category);
    }
    if (result.category === 'unknown') assert.equal(result.confidence, 'low', id);
    if (process.env.AUDIT) {
      console.log([id, notes, result.cause, result.fix, ...result.evidence.map(line => line.text)].join(' | '));
    }
  }
  console.log({ scores, correct: 35 - misses.length, misses, citations });
  assert.ok(misses.length <= 7);
  assert.equal(scores.unknown, 5);
});

test('mask synthetic values before diagnosis, preserving line positions', () => {
  const samples = [
    ['password=sample123 token=demo', 'password=[REDACTED] token=[REDACTED]'],
    ['Authorization: Bearer dummy', 'Authorization: [REDACTED]'],
    ['dev@example.org 192.0.2.1 2001:db8::1', '[REDACTED] [REDACTED] [REDACTED]'],
    ['-----BEGIN PRIVATE KEY-----\r\nsample\n-----END PRIVATE KEY-----',
      '[REDACTED]\n[REDACTED]\n[REDACTED]']
  ];
  for (const [raw, expected] of samples) {
    assert.equal(prepareLog(raw).map(line => line.text).join('\n'), expected);
  }
  assert.deepEqual(diagnose(prepareLog('')).evidence, []);
  assert.equal(diagnose(prepareLog('')).category, 'unknown');
});