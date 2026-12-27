import { prepareLog, readLog } from './input.mjs';

import { diagnose } from './diagnosis.mjs';

const paste = document.querySelector('#paste');
const file = document.querySelector('#file');
const clear = document.querySelector('#clear');
const status = document.querySelector('#status');
const result = document.querySelector('#result');
const category = document.querySelector('#category');
const confidence = document.querySelector('#confidence');
const cause = document.querySelector('#cause');
const fix = document.querySelector('#fix');
const evidence = document.querySelector('#evidence');
const preview = document.querySelector('#preview');
let revision = 0;

function reset() {
  revision += 1;
  file.value = '';
  result.hidden = true;
  result.querySelector('details').open = false;
  evidence.replaceChildren();
  for (const element of [category, confidence, cause, fix, preview]) {
    element.textContent = '';
  }
  status.textContent = '';
  return revision;
}

function show(lines) {
  const diagnosis = diagnose(lines);
  const numbers = diagnosis.evidence.map(line => line.number);
  const label = numbers.length === 1 ? 'Line ' : 'Lines ';
  const citation = numbers.length ? ' [' + label + numbers.join(', ') + ']' : '';
  category.textContent = diagnosis.category + citation;
  confidence.textContent = 'Confidence: ' + diagnosis.confidence + citation;
  cause.textContent = diagnosis.cause + citation;
  fix.textContent = diagnosis.fix + citation;

  for (const line of diagnosis.evidence) {
    const row = document.createElement('div');
    const number = document.createElement('span');
    const excerpt = document.createElement('code');
    number.textContent = 'Line ' + line.number;
    excerpt.textContent = line.text;
    row.append(number, excerpt);
    evidence.append(row);
  }
  if (!numbers.length) evidence.textContent = 'No diagnostic lines available.';
  result.hidden = false;
  status.textContent = 'Analysis complete. ' + diagnosis.category + ', ' + diagnosis.confidence + ' confidence.' + citation;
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