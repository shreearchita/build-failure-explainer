const mask = '[REDACTED]';
const privateKey = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|$)/g;
const credentials = /\b((?:[\w.-]*(?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|credential|authorization|cookie))["']?\s*[:=]\s*)(?:(?:Bearer|Basic)\s+)?(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi;
const tokens = /\b(?:Bearer|Basic)\s+[A-Za-z0-9+/_.=-]+|\b(?:gh[pousr]_|github_pat_|glpat-|xox[baprs]-|sk-)[\w-]+|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\beyJ[\w-]+\.[\w-]+\.[\w-]+/gi;
const email = /[\w.!#$%&'*+/=?^_`{|}~-]+@[\w-]+(?:\.[\w-]+)*/g;
const ipv4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const ipv6 = /(?<![\w:])(?:[a-f\d]{0,4}:){2,8}[a-f\d]{0,4}(?:\.\d{1,3}){0,3}(?:%[\w.-]+)?(?![\w:])/gi;

function maskAddress(address) {
  return address.includes('::') || address.split(':').length + (address.includes('.') ? 1 : 0) === 8 ? mask : address;
}

function maskLine(line) {
  return line
    .replace(/(\/\/)[^/\s@]+@/g, '$1[REDACTED]@')
    .replace(/(\b(?:Authorization|Cookie|Set-Cookie)\s*:\s*).+/gi, '$1[REDACTED]')
    .replace(/(\b(?:password|secret|token|api[_-]?key)\s*=\s*)["'][^"']*$/gi, '$1[REDACTED]')
    .replace(credentials, '$1[REDACTED]')
    .replace(tokens, mask)
    .replace(email, mask)
    .replace(ipv6, maskAddress)
    .replace(ipv4, mask);
}

export function prepareLog(text) {
  if (!text) return [];
  const masked = text.replace(privateKey, block => block.replace(/[^\r\n]+/g, mask));
  return masked.split(/\r\n|\r|\n/).map((line, index) => ({
    number: index + 1,
    text: maskLine(line)
  }));
}

export async function readLog(file) {
  const bytes = await file.arrayBuffer();
  return prepareLog(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}