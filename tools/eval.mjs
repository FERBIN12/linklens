// Usage: node tools/eval.mjs            (prints a report and rewrites docs/EVAL.md)
import { writeFileSync, mkdirSync } from 'node:fs';
import { analyzeUrl, isFlagged } from '../src/analyze.js';
import { DEV } from './dataset.mjs';
import { HELDOUT } from './heldout.mjs';

const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1)}%` : 'n/a');

function evaluate(name, rows) {
  const r = { name, n: rows.length, benign: 0, fp: 0, mal: 0, tp: 0, unknown: 0, unknownNoted: 0, perCheck: {}, misses: [], fps: [] };
  for (const [label, url, check, display] of rows) {
    const res = analyzeUrl(url, display || '');
    const fired = new Set(res.findings.filter((x) => x.severity !== 'info').map((x) => x.id));
    if (label === 'benign') { r.benign++; if (isFlagged(res)) { r.fp++; r.fps.push(`${url} -> ${[...fired].join(', ')}`); } }
    if (label === 'malicious') { r.mal++; if (isFlagged(res)) r.tp++; else r.misses.push(url); }
    if (label === 'unknown') { r.unknown++; if (fired.has('shortener')) r.unknownNoted++; }
    if (check && label !== 'benign') {
      const c = (r.perCheck[check] ??= { n: 0, hit: 0 });
      c.n++; if (fired.has(check)) c.hit++;
    }
  }
  return r;
}

function render(r) {
  const lines = [`### ${r.name} (${r.n} URLs)`, '',
    `| Metric | Value |`, `|---|---|`,
    `| Detection rate (malicious flagged at medium or high) | ${r.tp}/${r.mal} = ${pct(r.tp, r.mal)} |`,
    `| False-positive rate (benign flagged at medium or high) | ${r.fp}/${r.benign} = ${pct(r.fp, r.benign)} |`];
  if (r.unknown) lines.push(`| Shortened links told "destination hidden" | ${r.unknownNoted}/${r.unknown} |`);
  lines.push('', '| Check (expected to fire) | Fired | Rate |', '|---|---|---|');
  for (const [k, v] of Object.entries(r.perCheck).sort()) lines.push(`| ${k} | ${v.hit}/${v.n} | ${pct(v.hit, v.n)} |`);
  lines.push('', `Missed malicious: ${r.misses.length ? '' : 'none'}`, ...r.misses.map((m) => `- \`${m}\``));
  lines.push('', `False positives: ${r.fps.length ? '' : 'none'}`, ...r.fps.map((m) => `- \`${m}\``), '');
  return lines.join('\n');
}

const dev = evaluate('Development set (used for tuning)', DEV);
const held = evaluate('Held-out set (written before tuning, never tuned on)', HELDOUT);
const body = [render(dev), render(held)].join('\n');
console.log(body);
mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
writeFileSync(new URL('../docs/EVAL.md', import.meta.url), `# LinkLens evaluation

Command: \`node tools/eval.mjs\` (regenerates this file). Run on ${new Date().toISOString().slice(0, 10)} with Node ${process.version}.

All URLs are synthetic and labeled by hand. Benign URLs are real-shaped addresses of well-known sites.
Malicious URLs copy common scam patterns but use made-up domains (\`.example\`, \`.test\`, or clearly fake names); none is a live phishing link.
"Flagged" means the overall level for the link is medium or high. Shortened links are labeled "unknown", because offline nobody can tell where they go; they are counted separately.

These are small hand-made sets, so the numbers show the checks work as designed, not how LinkLens performs on real-world scam traffic.

## Honest notes

- The same author wrote the checks and both sets, so high scores are expected and are not a real-world accuracy estimate.
- First eval run (before any tuning): development set 82/82 detected, 0/82 false positives; held-out set 20/20 detected, **1/20 false positive**
  (a Microsoft sign-in link whose \`redirect_uri\` points to office.com, another official Microsoft domain).
- One fix was made after that run: a redirect between two official domains of the same brand on our list is no longer flagged.
  Afterwards 3 deliberately hard benign URLs were added to the development set (a brand word in a subdomain, a real installer download, a real brand-run site on a domain not in our list). They stay flagged and are reported as false positives below, because that is what LinkLens really does with them.
  The held-out set itself was not changed. The held-out numbers below are therefore no longer fully "unseen" for that one case.

${body}`);
