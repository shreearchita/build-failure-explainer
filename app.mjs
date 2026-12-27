import { prepareLog, readLog } from './input.mjs';

const paste = document.querySelector('#paste');
const file = document.querySelector('#file');
const clear = document.querySelector('#clear');
const status = document.querySelector('#status');
const preview = document.querySelector('#preview');
let revision = 0;

function reset() {
  revision += 1;
  file.value = '';
  preview.textContent = '';
  status.textContent = '';
  return revision;
}

function show(lines) {
  status.textContent = lines.length ? 'Masked log' : 'The log is empty.';
  preview.textContent = lines.map(line => line.number + '  ' + line.text).join('\n');
}

document.addEventListener('paste', event => {
  event.preventDefault();
  reset();
  show(prepareLog(event.clipboardData.getData('text/plain')));
});

paste.addEventListener('click', async () => {
  const current = reset();
  try {
    const text = await navigator.clipboard.readText();
    if (current === revision) show(prepareLog(text));
  } catch {
    if (current === revision) status.textContent = 'Use Ctrl+V or Command+V to paste.';
  }
});

file.addEventListener('change', async () => {
  const selected = file.files[0];
  const current = reset();
  if (!selected) return;
  status.textContent = 'Reading file…';
  try {
    const lines = await readLog(selected);
    if (current === revision) show(lines);
  } catch {
    if (current === revision) status.textContent = 'Choose a readable UTF-8 text file.';
  }
});

clear.addEventListener('click', reset);
paste.disabled = false;
file.disabled = false;
clear.disabled = false;
status.textContent = 'Paste with Ctrl+V or Command+V, or choose a file.';