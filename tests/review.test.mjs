import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareLog } from '../input.mjs';
import { diagnose } from '../diagnosis.mjs';

test('recognize specific failures without relying on the build summary', () => {
  const samples = [
    ['compile', 'Service.java:17: error: incompatible types: Object cannot be converted to String'],
    ['test', '[ERROR] Tests run: 4, Failures: 0, Errors: 2, Skipped: 1'],
    ['infra', '[ERROR] java.nio.file.FileSystemException: /tmp/out: No space left on device'],
    ['timeout', 'java.util.concurrent.TimeoutException: operation exceeded 10 seconds']
  ];
  for (const [category, text] of samples) {
    const result = diagnose(prepareLog('Started\n' + text + '\nFinished: FAILURE'));
    assert.equal(result.category, category);
    assert.deepEqual(result.evidence, [{ number: 2, text }]);
  }
});

test('ignore incidental mentions, successful counts and configured limits', () => {
  const raw = [
    '+ echo "No space left on device"',
    'Timeout set to expire in 5 minutes',
    '[INFO] Tests run: 3, Failures: 0, Errors: 0',
    '[INFO] incompatible types are handled by the validator',
    'Finished: FAILURE'
  ].join('\n');
  assert.equal(diagnose(prepareLog(raw)).category, 'unknown');
});