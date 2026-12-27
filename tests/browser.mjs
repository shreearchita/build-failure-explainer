import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { once } from 'node:events';

const chrome = process.env.CHROME_BIN || 'chrome';
const assets = new Map();
for (const name of ['index.html', 'style.css', 'app.mjs', 'input.mjs', 'diagnosis.mjs',
  'tests/fixtures.mjs', 'tests/browser-page.mjs']) {
  const path = process.env.APP_DIR && !name.startsWith('tests/')
    ? resolve(process.env.APP_DIR, name)
    : new URL('../' + name, import.meta.url);
  const text = await readFile(path, 'utf8');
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
      if (result.value) {
        assert.equal(result.value, 'passed-35');
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    const evaluate = async expression => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression, returnByValue: true
      }, sessionId);
      assert.ok(!exceptionDetails, 'Browser evaluation failed');
      return result.value;
    };
    async function key(key, code, windowsVirtualKeyCode, modifiers = 0) {
      for (const type of ['keyDown', 'keyUp']) {
        const text = type === 'keyDown' && key === 'Enter' ? '\r' : type === 'keyDown' && key === ' ' ? ' ' : '';
        await send('Input.dispatchKeyEvent', { type, key, code, text, windowsVirtualKeyCode, modifiers }, sessionId);
      }
    }
    async function tab(expected, reverse = false) {
      await key('Tab', 'Tab', 9, reverse ? 8 : 0);
      const focus = await evaluate('document.activeElement.id || document.activeElement.localName');
      assert.equal(focus, expected);
      assert.ok(await evaluate('document.activeElement.matches(":focus-visible")'), expected);
    }
    await evaluate(String.raw`(() => {
      const data = new DataTransfer();
      data.setData('text/plain', '[ERROR] /src/Long.java:[1,7] cannot find symbol ' + 'X'.repeat(400) + '\n[INFO] Running'.repeat(50));
      document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, cancelable: true }));
    })()`);
    await tab('paste');
    await tab('file');
    await tab('clear');
    await tab('summary');
    await key('Enter', 'Enter', 13);
    assert.ok(await evaluate('document.querySelector("details").open'));
    for (const width of [320, 390, 768]) {
      await send('Emulation.setDeviceMetricsOverride', {
        width, height: 800, deviceScaleFactor: 1, mobile: true
      }, sessionId);
      const layout = await evaluate(`({
        width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        excerpt: document.querySelector('code').clientWidth,
        preview: document.querySelector('pre').clientWidth,
        clear: document.querySelector('#clear').getBoundingClientRect().width,
        file: document.querySelector('#file').getBoundingClientRect().width
      })`);
      if (width <= 390) assert.ok(layout.excerpt >= width - 96, 'Narrow evidence column');
      assert.ok(layout.clear >= 44 && layout.file <= width, 'Control widths');
      assert.equal(layout.width, width);
      assert.equal(layout.scroll, width);
    }
    await tab('preview');
    await key('End', 'End', 35);
    for (let attempt = 0; attempt < 20; attempt++) {
      if (await evaluate('document.querySelector("pre").scrollTop > 0')) break;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    assert.ok(await evaluate('document.querySelector("pre").scrollTop > 0'), 'Keyboard scroll');
    await tab('summary', true);
    await tab('clear', true);
    await key(' ', 'Space', 32);
    assert.ok(await evaluate('document.querySelector("#result").hidden'));
    console.log('Keyboard and narrow layout checks passed at 320, 390 and 768 CSS pixels.');
    return 'passed-35';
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
