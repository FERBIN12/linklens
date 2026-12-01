import { parseLink, extractLinks } from './url.js';
import { CHECKS, SEVERITY_RANK } from './checks.js';

const MAX_DEPTH = 3;

export const VERDICTS = {
  high: { label: 'Strong warning signs found', advice: 'We would not open this link.' },
  medium: { label: 'Warning signs found', advice: 'Be careful. Check with the sender another way before opening.' },
  low: { label: 'No strong warning signs found', advice: 'That does not prove it is safe. Only open it if you expected it.' },
  info: { label: 'No warning signs found', advice: 'That does not prove it is safe. LinkLens only reads the address; it cannot see the page.' },
};

/** Analyse one link (never fetches it). */
export function analyzeUrl(url, display = '', depth = 0) {
  const p = parseLink(url);
  const ctx = { p, display, depth };
  const nested = depth < MAX_DEPTH ? (u) => analyzeUrl(u, '', depth + 1) : null;
  const findings = p.valid ? CHECKS.flatMap((c) => c(ctx, nested)) : [{ id: 'invalid', severity: 'medium', title: 'This address is malformed', explain: 'The address could not be read properly, which is unusual for an honest link.', action: 'Do not open it.' }];
  findings.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
  const level = findings.reduce((acc, x) => (SEVERITY_RANK[x.severity] > SEVERITY_RANK[acc] ? x.severity : acc), 'info');
  return { url: p.input, display, scheme: p.scheme, host: p.host, hostUnicode: p.hostUnicode, reg: p.reg, findings, level, verdict: VERDICTS[level] };
}

/** Analyse a whole pasted message: extract every link, analyse each. */
export function analyzeText(text) {
  const links = extractLinks(text).slice(0, 50);
  const results = links.map((l) => ({ ...analyzeUrl(l.url, l.display), source: l.source }));
  const level = results.reduce((acc, r) => (SEVERITY_RANK[r.level] > SEVERITY_RANK[acc] ? r.level : acc), 'info');
  return { results, level, verdict: VERDICTS[level] };
}

export const isFlagged = (r) => SEVERITY_RANK[r.level] >= SEVERITY_RANK.medium;
