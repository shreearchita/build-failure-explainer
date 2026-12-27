import { fixtures } from './fixtures.mjs';

const get = id => document.getElementById(id);
const result = get('result');
const status = get('status');

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function paste(text) {
  const data = new DataTransfer();
  data.setData('text/plain', text);
  document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, cancelable: true }));
}

async function upload(content) {
  const data = new DataTransfer();
  data.items.add(new File([content], 'fixture.log'));
  const input = get('file');
  input.files = data.files;
  const done = new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (status.textContent === 'Reading file…') return;
      observer.disconnect();
      resolve();
    });
    observer.observe(status, { childList: true });
  });
  input.dispatchEvent(new Event('change'));
  await done;
}

function checkReport(id, reference) {
  check(!result.hidden, id + ' missing report');
  const rows = [...get('evidence').children];
  check(rows.length > 0, id + ' missing evidence');
  const numbers = rows.map(row => {
    const number = Number(row.querySelector('span').textContent.slice(5));
    check(row.querySelector('code').textContent === reference[number - 1], id + ' excerpt');
    return number;
  });
  const label = numbers.length === 1 ? 'Line ' : 'Lines ';
  const citation = '[' + label + numbers.join(', ') + ']';
  for (const field of ['category', 'cause', 'confidence', 'fix']) {
    const text = get(field).textContent;
    check(text.endsWith(citation) && text.length > citation.length + 1, id + ' ' + field);
  }
  const expected = reference.map((line, i) => (i + 1) + '  ' + line).join('\n');
  check(get('preview').textContent === expected, id + ' preview');
  check(!result.querySelector('script, img') && !window.injected, id + ' markup');
  return result.textContent;
}

async function run() {
  await document.fonts.ready;
  const initialRequests = performance.getEntriesByType('resource').length;
  for (const [id, , , , raw] of fixtures) {
    const reference = raw.replace('192.0.2.7', '[REDACTED]').split(/\r\n|\r|\n/);
    paste(raw);
    const pasted = checkReport(id, reference);
    await upload(raw);
    check(checkReport(id, reference) === pasted, id + ' paste/file parity');
  }

  const sensitive = 'password=sample token=dummy dev@example.org 192.0.2.1 2001:db8::1';
  const masked = 'password=[REDACTED] token=[REDACTED] [REDACTED] [REDACTED] [REDACTED]';
  const diagnostic = '[ERROR] /src/A.java:[1,2] cannot find symbol ';
  const raw = diagnostic + sensitive;
  paste(raw);
  checkReport('masking', [diagnostic + masked]);
  await upload(raw);
  checkReport('file masking', [diagnostic + masked]);
  await upload(new Uint8Array([255]));
  check(result.hidden && status.textContent.includes('UTF-8'), 'invalid file');
  paste('');
  check(get('category').textContent === 'unknown' && !get('evidence').children.length, 'empty');
  paste(raw);
  get('clear').click();
  check(result.hidden && !result.textContent.includes(masked), 'clear');
  check(!localStorage.length && !sessionStorage.length && !document.cookie, 'storage');
  check(!(await indexedDB.databases()).length && !(await caches.keys()).length, 'databases');
  check(performance.getEntriesByType('resource').length === initialRequests, 'network');
  document.body.dataset.test = 'passed-' + fixtures.length;
}

run().catch(error => {
  document.body.dataset.test = error.message;
});