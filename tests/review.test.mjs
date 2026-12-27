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
test('redact command flags, punctuation and multiline secrets without shifting citations', () => {
  const raw = [
    'curl --token dummy1 --password "dummy2 words"',
    'mvn -Dpassword=dummy3,dummy4 -DapiKey=dummy5;dummy6',
    'api_token="dummy7',
    'dummy8 words"',
    'private_key: |',
    '  dummy9',
    '  dummy10',
    '[INFO] normal output',
    '<password>dummy11</password>',
    'curl -u sample:dummy12 https://example.org',
    'https://sample:dummy13@example.org',
    '[ERROR] /src/Example.java:[8,1] incompatible types'
  ].join('\r\n');
  const lines = prepareLog(raw);
  assert.doesNotMatch(JSON.stringify(lines), /dummy/);
  assert.equal(lines.length, 12);
  assert.equal(lines[7].text, '[INFO] normal output');
  assert.deepEqual(diagnose(lines).evidence, [lines[11]]);
});
