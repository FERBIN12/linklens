import { analyzeText } from './analyze.js';
import { EXAMPLES } from './examples.js';

const $ = (sel) => document.querySelector(sel);
const input = $('#message');
const results = $('#results');
const summary = $('#summary');

const ICON = { high: '!', medium: '!', low: 'i', info: 'i' };
const SEV_TEXT = { high: 'Strong warning', medium: 'Warning', low: 'Note', info: 'Info' };

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v; else node.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null && c !== false) node.append(c);
  return node; // text is always added as text nodes, never as HTML
}

function hostLine(r) {
  if (!r.host) return el('p', { class: 'host' }, `Type: ${r.scheme}: link (no website)`);
  const shown = r.hostUnicode || r.host;
  const reg = r.hostUnicode && r.reg && r.hostUnicode !== r.host ? shown.split('.').slice(-r.reg.split('.').length).join('.') : r.reg;
  const i = reg ? shown.lastIndexOf(reg) : -1;
  return el('p', { class: 'host' }, 'Goes to: ',
    i > 0 ? el('span', { class: 'sub' }, shown.slice(0, i)) : null,
    i >= 0 ? el('strong', { class: 'reg' }, reg) : shown);
}

function findingItem(f) {
  return el('li', { class: `finding sev-${f.severity}` },
    el('span', { class: 'badge', 'aria-hidden': 'true' }, ICON[f.severity]),
    el('div', {},
      el('p', { class: 'f-title' }, el('span', { class: 'visually-hidden' }, `${SEV_TEXT[f.severity]}: `), f.title),
      el('p', {}, f.explain),
      el('p', { class: 'todo' }, el('strong', {}, 'What to do: '), f.action),
      f.nested ? el('div', { class: 'nested' }, el('p', { class: 'nested-label' }, 'The hidden address:'), card(f.nested, true)) : null));
}

function card(r, nested = false) {
  const H = nested ? 'h4' : 'h3';
  return el('article', { class: `card level-${r.level}` },
    el('div', { class: 'card-head' },
      el(H, {}, el('span', { class: 'pill' }, r.verdict.label)),
      el('p', { class: 'advice' }, r.verdict.advice)),
    el('p', { class: 'raw' }, el('span', { class: 'label' }, 'Link: '), el('code', {}, r.url)),
    r.display ? el('p', { class: 'raw' }, el('span', { class: 'label' }, 'Text shown: '), el('code', {}, r.display)) : null,
    hostLine(r),
    el('ul', { class: 'findings' }, r.findings.map(findingItem)));
}

function run() {
  const text = input.value;
  results.replaceChildren();
  if (!text.trim()) {
    summary.textContent = 'Paste a link or a message first.';
    summary.className = 'summary';
    return;
  }
  const out = analyzeText(text);
  if (!out.results.length) {
    summary.textContent = 'No links found in this text. If the message asks you to call a number or reply with personal details, that can be a scam too.';
    summary.className = 'summary level-info';
    return;
  }
  const n = out.results.length;
  const flagged = out.results.filter((r) => r.level === 'high' || r.level === 'medium').length;
  summary.className = `summary level-${out.level}`;
  summary.textContent = `${n} link${n > 1 ? 's' : ''} found. ${flagged ? `${flagged} with warning signs. ${out.verdict.advice}` : 'No warning signs found in the addresses. That does not prove they are safe: LinkLens cannot see the pages.'}`;
  results.append(...out.results.map((r) => card(r)));
}

$('#form').addEventListener('submit', (e) => { e.preventDefault(); run(); });
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
$('#clear').addEventListener('click', () => { input.value = ''; results.replaceChildren(); summary.textContent = ''; summary.className = 'summary'; input.focus(); });

const list = $('#examples');
EXAMPLES.forEach((ex) => {
  list.append(el('li', {}, (() => {
    const b = el('button', { type: 'button', class: 'example' }, ex.title);
    b.addEventListener('click', () => { input.value = ex.text; run(); });
    return b;
  })()));
});
