import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareLog, readLog } from '../input.mjs';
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

test('cite Java syntax diagnostics from Maven and javac before generic summaries', () => {
  const samples = [
    "[ERROR] /src/Cart.java:[12,8] ';' expected",
    "Main.java:9: error: ')' expected",
    'Main.java:10: error: illegal start of expression',
    '[ERROR] /src/View.java:[2,3] unclosed string literal',
    'Main.java:22: error: reached end of file while parsing'
  ];
  for (const text of samples) {
    const result = diagnose(prepareLog('[ERROR] COMPILATION ERROR\n\n' + text));
    assert.equal(result.category, 'compile');
    assert.equal(result.confidence, 'high');
    assert.match(result.cause, /syntax error/);
    assert.deepEqual(result.evidence, [{ number: 3, text }]);
  }
});

test('identify JVM allocation failures without assuming heap exhaustion', () => {
  const samples = [
    'java.lang.OutOfMemoryError',
    '[ERROR] java.lang.OutOfMemoryError: Java heap space',
    'Caused by: java.lang.OutOfMemoryError: Metaspace',
    'Exception in thread "main" java.lang.OutOfMemoryError: unable to create native thread'
  ];
  for (const text of samples) {
    const result = diagnose(prepareLog('Started\n' + text + '\nFinished: FAILURE'));
    assert.equal(result.category, 'infra');
    assert.match(result.cause, /JVM/);
    assert.deepEqual(result.evidence, [{ number: 2, text }]);
  }
});

test('ignore incidental mentions of syntax and memory errors', () => {
  const raw = [
    "[INFO] Example.java:1: error: ';' expected",
    '+ echo java.lang.OutOfMemoryError',
    '[INFO] Handling java.lang.OutOfMemoryError in a test',
    'Finished: FAILURE'
  ].join('\n');
  assert.equal(diagnose(prepareLog(raw)).category, 'unknown');
});

test('mask attributed XML credentials and host-prefixed IPv6 for both inputs', async () => {
  const raw = [
    '[INFO] <password type="text">demo-only-123</password> ready',
    '[INFO] host:2001:db8::7 and client=192.0.2.44',
    '<password type="text" label="a>b">',
    'synthetic-value',
    '</password>',
    '[INFO] host:::1',
    '[INFO] Method::reference and demo:library:jar:1',
    '[INFO] <password enabled="false"/> next',
    '[ERROR] /src/App.java:[2,7] cannot find symbol host:2001:db8::3'
  ].join('\r\n');
  const expected = [
    '[INFO] [REDACTED] ready',
    '[INFO] host:[REDACTED] and client=[REDACTED]',
    '[REDACTED]',
    '[REDACTED]',
    '[REDACTED]',
    '[INFO] host:[REDACTED]',
    '[INFO] Method::reference and demo:library:jar:1',
    '[INFO] [REDACTED] next',
    '[ERROR] /src/App.java:[2,7] cannot find symbol host:[REDACTED]'
  ].map((text, index) => ({ number: index + 1, text }));
  for (const lines of [prepareLog(raw), await readLog(new Blob([raw]))]) {
    assert.deepEqual(lines, expected);
    assert.deepEqual(diagnose(lines).evidence, [expected[8]]);
  }
});

test('ignore shell traces that print compiler diagnostics', () => {
  for (const command of [
    '+ echo "Example.java:4: error: cannot find symbol"',
    '[08:01:02] + printf "Demo.java:8: error: package demo does not exist"'
  ]) {
    const result = diagnose(prepareLog(command + '\nERROR: script returned exit code 7'));
    assert.equal(result.category, 'unknown');
    assert.equal(result.confidence, 'low');
    assert.deepEqual(result.evidence, [{ number: 2, text: 'ERROR: script returned exit code 7' }]);
  }
});

test('cite the successful retry and later failure instead of blaming the earlier error', () => {
  const lines = prepareLog([
    '[ERROR] Could not find artifact demo:retry:jar:3 in central',
    '[Pipeline] retry',
    '[INFO] BUILD SUCCESS',
    'ERROR: script returned exit code 2',
    'Finished: FAILURE'
  ].join('\n'));
  const result = diagnose(lines);
  assert.equal(result.category, 'unknown');
  assert.equal(result.confidence, 'low');
  assert.deepEqual(result.evidence, [lines[1], lines[2], lines[4]]);
});

test('preserve failures without a successful retry and diagnostics in other stages', () => {
  const error = '[ERROR] Could not find artifact demo:retry:jar:3 in central';
  const retry = '[Pipeline] retry';
  const success = '[INFO] BUILD SUCCESS';
  const failure = 'Finished: FAILURE';
  const compile = '[ERROR] /src/App.java:[4,1] cannot find symbol';
  for (const sequence of [
    [error, retry, failure],
    [error, success, failure],
    [error, '[Pipeline] stage', retry, success, failure]
  ]) {
    const result = diagnose(prepareLog(sequence.join('\n')));
    assert.equal(result.category, 'dependency');
    assert.deepEqual(result.evidence, [{ number: 1, text: error }]);
  }
  const later = diagnose(prepareLog([error, retry, success, compile, failure].join('\n')));
  assert.equal(later.category, 'compile');
  assert.deepEqual(later.evidence, [{ number: 4, text: compile }]);
});
