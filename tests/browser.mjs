import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';

const chrome = process.env.CHROME_BIN || 'chrome';
const assets = new Map();
for (const name of ['index.html', 'style.css', 'app.mjs', 'input.mjs', 'diagnosis.mjs',
  'tests/fixtures.mjs', 'tests/browser-page.mjs']) {
  const text = await readFile(new URL('../' + name, import.meta.url), 'utf8');
  assets.set('/' + name, text);
}
assets.set('/index.html', assets.get('/index.html').replace('</body>',
  '<script type="module" src="./tests/browser-page.mjs"></script></body>'));

const unexpected = [];
const server = createServer((req, res) => {
  const path = req.url;
  if (req.method === 'GET' && path === '/favicon.ico') return res.writeHead(204).end();
  if (req.method !== 'GET' || !assets.has(path)) {
    unexpected.push(req.method);
    return res.writeHead(404).end();
  }
  const type = path.endsWith('.html') ? 'text/html' : path.endsWith('.css') ? 'text/css' : 'text/javascript';
  res.setHeader('Content-Type', type + '; charset=utf-8');
  res.end(assets.get(path));
});

// Use an isolated Chrome profile and a private pipe. Wait for the page's
// completion marker because file reads can outlast a virtual time budget.
async function checkChrome(profile, url) {
  const browser = spawn(chrome, [
    '--headless', '--disable-background-networking', '--no-first-run',
    '--user-data-dir=' + profile, '--remote-debugging-pipe', 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const pending = new Map();
  let nextId = 0;
  let buffer = '';
  const output = browser.stdio[4];
  output.setEncoding('utf8');
  output.on('data', chunk => {
    buffer += chunk;
    const messages = buffer.split('\0');
    buffer = messages.pop();
    for (const message of messages) {
      const reply = JSON.parse(message);
      const request = pending.get(reply.id);
      if (!request) continue;
      pending.delete(reply.id);
      if (reply.error) request.reject(new Error(reply.error.message));
      else request.resolve(reply.result);
    }
  });

  function send(method, params = {}, sessionId) {
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }

  const deadline = setTimeout(() => browser.kill(), 20000);
  try {
    await once(browser, 'spawn');
    browser.on('exit', () => {
      for (const request of pending.values()) request.reject(new Error('Chrome exited early'));
    });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.navigate', { url }, sessionId);
    for (;;) {
      const { result } = await send('Runtime.evaluate', {
        expression: 'document.body?.dataset.test'
      }, sessionId);
      if (result.value) return result.value;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  } finally {
    if (browser.exitCode === null && browser.signalCode === null && browser.pid) {
      const exited = once(browser, 'exit');
      browser.stdio[3].write(JSON.stringify({ id: ++nextId, method: 'Browser.close' }) + '\0');
      await exited;
    }
    clearTimeout(deadline);
  }
}

const profile = await mkdtemp(join(tmpdir(), 'build-explainer-test-'));
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/index.html';
  const outcome = await checkChrome(profile, url);
  assert.equal(outcome, 'passed-35', outcome || 'Browser checks did not finish');
  assert.deepEqual(unexpected, []);
  console.log('Chrome: 35 paste/file pairs, citations, masking, markup, invalid file, empty input, clear, storage and network checks passed.');
} finally {
  server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}