// Offline URL parsing and extraction. Nothing here fetches anything.
import { hostToUnicode } from './punycode.js';
import { registrableDomain, SUFFIXES } from './psl.js';

/**
 * Parse a link the way a browser roughly would, but keep the RAW host too
 * (the built-in URL parser silently rewrites tricks like decimal IPs, which we want to see).
 */
export function parseLink(input) {
  let raw = String(input).trim();
  let assumedScheme = false;
  let m = /^([a-z][a-z0-9+.-]*):/i.exec(raw);
  if (!m || (!/^(https?|ftp|file|data|javascript|vbscript|blob|mailto|tel|sms)$/i.test(m[1]) && !raw.slice(m[0].length).startsWith('//'))) {
    raw = `http://${raw}`;
    assumedScheme = true;
    m = /^([a-z][a-z0-9+.-]*):/i.exec(raw);
  }
  const scheme = m[1].toLowerCase();
  const out = { input: String(input).trim(), scheme, assumedScheme, userinfo: '', rawHost: '', host: '', hostUnicode: '', port: '', path: '', query: '', fragment: '', reg: '', valid: true };
  let rest = raw.slice(m[0].length);
  if (!/^[\\/]{2}/.test(rest)) { out.path = rest; return out; } // data:, javascript:, mailto: ...
  rest = rest.replace(/^[\\/]{2}/, '');
  const end = rest.search(/[/?#\\]/);
  const authority = end < 0 ? rest : rest.slice(0, end);
  let tail = end < 0 ? '' : rest.slice(end);
  const at = authority.lastIndexOf('@');
  if (at >= 0) out.userinfo = authority.slice(0, at);
  let hostport = authority.slice(at + 1);
  if (hostport.startsWith('[')) {
    const close = hostport.indexOf(']');
    out.rawHost = hostport.slice(0, close + 1);
    out.port = hostport.slice(close + 2);
  } else {
    const colon = hostport.lastIndexOf(':');
    if (colon >= 0 && /^\d*$/.test(hostport.slice(colon + 1))) { out.port = hostport.slice(colon + 1); hostport = hostport.slice(0, colon); }
    out.rawHost = hostport;
  }
  const hash = tail.indexOf('#');
  if (hash >= 0) { out.fragment = tail.slice(hash + 1); tail = tail.slice(0, hash); }
  const q = tail.indexOf('?');
  if (q >= 0) { out.query = tail.slice(q + 1); tail = tail.slice(0, q); }
  out.path = tail;

  let host = out.rawHost;
  try { host = decodeURIComponent(host); } catch { /* keep */ }
  host = host.toLowerCase().replace(/[。．｡]/g, '.').replace(/\.$/, '');
  // Let the platform turn Unicode into the ASCII (xn--) form when it can.
  if (!host.startsWith('[') && /[^\x00-\x7f]/.test(host)) {
    try { host = new URL(`http://${host}/`).hostname; } catch { out.valid = false; }
  }
  out.host = host;
  out.hostUnicode = hostToUnicode(host);
  out.reg = ipKind(out.rawHost) ? host : registrableDomain(host);
  if (!host) out.valid = false;
  return out;
}

/** Recognise IP-address hosts, including the disguised forms browsers still accept. */
export function ipKind(rawHost) {
  const h = String(rawHost).toLowerCase();
  if (h.startsWith('[')) return 'ipv6';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) && !/(^|\.)0\d/.test(h)) return 'dotted';
  if (/^0x[0-9a-f]+$/.test(h) || /^(0x[0-9a-f]+|\d+)(\.(0x[0-9a-f]+|\d+)){1,3}$/.test(h) && /0x/.test(h)) return 'hex';
  if (/^\d{8,10}$/.test(h)) return 'decimal';
  if (/^\d+(\.\d+){1,3}$/.test(h) && /(^|\.)0\d/.test(h)) return 'octal';
  return null;
}

const TLD_ALT = [...SUFFIXES].filter((s) => !s.includes('.')).sort((a, b) => b.length - a.length).join('|');
const BARE_DOMAIN = new RegExp(`(?:^|(?<=[\\s(<"'“]))((?:[a-z0-9\\u00a1-\\uffff](?:[a-z0-9\\u00a1-\\uffff-]*[a-z0-9\\u00a1-\\uffff])?\\.)+(?:${TLD_ALT})(?::\\d+)?(?:[/?#][^\\s<>"']*)?)(?=$|[\\s)>"'”,;!]|\\.(?:\\s|$))`, 'giu');
const SCHEME_URL = /\b(?:https?|ftp|file):[^\s<>"'“”]+|\b(?:javascript|vbscript):[^\s<>"'“”]+|\bdata:[a-z]+\/[a-z0-9.+-]+[;,][^\s<>"'“”]+/gi;

function trimTrailing(u) {
  // Sentence punctuation is almost never part of a link; balanced ")" is kept.
  let s = u.replace(/[.,;:!?'"”’]+$/, '');
  while (s.endsWith(')') && (s.match(/\(/g) || []).length < (s.match(/\)/g) || []).length) s = s.slice(0, -1);
  return s;
}

/**
 * Extract every link from pasted text. HTML <a href> and markdown [text](url) keep their
 * visible text so we can compare it with the real destination.
 */
export function extractLinks(text) {
  const found = [];
  let rest = String(text);
  const blank = (s) => ' '.repeat(s.length);
  const html = /<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a\s*>/gi;
  rest = rest.replace(html, (all, a, b, c, inner) => {
    const display = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    found.push({ url: decodeEntities(a ?? b ?? c ?? ''), display, source: 'html' });
    return blank(all);
  });
  const md = /\[([^\]\n]{1,300})\]\(\s*<?([^)\s>]+)>?\s*\)/g;
  rest = rest.replace(md, (all, display, url) => { found.push({ url, display: display.trim(), source: 'markdown' }); return blank(all); });
  rest = rest.replace(SCHEME_URL, (all) => { found.push({ url: trimTrailing(all), display: '', source: 'text' }); return blank(all); });
  rest = rest.replace(BARE_DOMAIN, (all, d) => { found.push({ url: trimTrailing(d), display: '', source: 'text' }); return blank(all); });
  // Raw IP addresses typed without a scheme (e.g. "192.0.2.4/login").
  rest.replace(/(?<![\w.])(\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\/[^\s<>"']*)/g, (all, d) => { found.push({ url: trimTrailing(d), display: '', source: 'text' }); return all; });
  const seen = new Set();
  return found.filter((f) => f.url && !seen.has(f.url + '\u0000' + f.display) && seen.add(f.url + '\u0000' + f.display));
}

function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
}
