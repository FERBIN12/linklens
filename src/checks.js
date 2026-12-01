// Each check is a pure function: (ctx) => Finding[]. A Finding is
// { id, severity: 'high'|'medium'|'low'|'info', title, explain, action }.
import { BRANDS, skeleton, editDistance, brandForDomain, scriptsOf } from './brands.js';
import { registrableDomain } from './psl.js';
import { parseLink, ipKind } from './url.js';

export const SEVERITY_RANK = { info: 0, low: 1, medium: 2, high: 3 };
const f = (id, severity, title, explain, action, extra = {}) => ({ id, severity, title, explain, action, ...extra });

export const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 'rb.gy', 't.ly', 'tiny.cc', 'bl.ink', 's.id', 'v.gd', 'lnkd.in', 'qrco.de', 'shorte.st', 'adf.ly', 'amzn.to', 'tr.im', 'x.co', 'soo.gd', 'clck.ru', 'urlz.fr']);

function label(reg) { return reg.split('.')[0]; }

/** 1. Visible link text names a different site than the real destination. */
export function checkTextMismatch(ctx) {
  const text = (ctx.display || '').trim();
  if (!text || !ctx.p.reg) return [];
  const m = /^(?:[a-z]+:\/\/)?((?:[a-z0-9¡-￿-]+\.)+[a-z¡-￿]{2,})(?:[:/?#]\S*)?$/iu.exec(text);
  if (!m) return [];
  const shown = parseLink(text);
  if (!shown.reg || shown.reg === ctx.p.reg) return [];
  return [f('text-mismatch', 'high', 'The link text shows a different website',
    `The text you see says "${shown.reg}", but clicking it would actually go to "${ctx.p.reg}". Scammers do this so a link looks familiar.`,
    `Do not click it. If you need ${shown.reg}, type that address yourself or use the official app.`)];
}

/** 2. Always report the registrable domain: the part of the address that someone actually owns. */
export function checkRegistrableDomain(ctx) {
  const { p } = ctx;
  if (!p.reg || ipKind(p.rawHost)) return [];
  const brand = brandForDomain(p.reg);
  const sub = p.host.length > p.reg.length ? p.host.slice(0, p.host.length - p.reg.length - 1) : '';
  return [f('real-domain', 'info', `Real destination: ${p.reg}`,
    `The website that controls this link is "${p.reg}" (read the end of the address, just before the first "/").${sub ? ` The part before it ("${sub}") is chosen freely by whoever owns ${p.reg}.` : ''}${brand ? ` ${p.reg} is on our list of official ${brand.name} addresses.` : ''}`,
    brand ? 'This matches an official address on our list, but a real site can still host a scam page, so stay alert.' : 'Ask yourself: is this the website you expected?', { reg: p.reg })];
}

/** 3. Look-alike (typosquat / homoglyph / punycode) of a commonly impersonated brand. */
export function checkLookalike(ctx) {
  const { p } = ctx;
  if (!p.reg || ipKind(p.rawHost) || brandForDomain(p.reg)) return [];
  const out = [];
  const asciiLabel = label(p.reg);
  const uniReg = p.hostUnicode.split('.').slice(-p.reg.split('.').length).join('.');
  const uniLabel = uniReg.split('.')[0];
  const sk = skeleton(uniLabel);
  const tokens = uniLabel.split(/[-_]/).filter(Boolean);
  if (asciiLabel.startsWith('xn--')) {
    const scripts = scriptsOf(uniLabel);
    if (scripts.size > 1) {
      out.push(f('punycode', 'high', 'The address mixes different alphabets',
        `"${p.reg}" is really "${uniReg}" written with letters from ${[...scripts].join(' and ')}. Mixing alphabets is a known trick to copy a real name letter for letter.`,
        'Do not open it. Type the real website address yourself.'));
    } else {
      out.push(f('punycode', 'low', 'International (non-English) characters in the address',
        `The address "${p.reg}" is the computer form of "${uniReg}". Many real sites use non-English letters, so this alone is not a warning sign.`,
        'Check that the name is the one you expected.'));
    }
  }
  for (const brand of BRANDS) {
    for (const tok of brand.tokens) {
      const tsk = skeleton(tok);
      let hit = null;
      if (uniLabel === tok) hit = ['medium', `Uses the name "${brand.name}" on an address that is not on our official list`, `"${p.reg}" is not one of the ${brand.name} addresses we know (${brand.domains.slice(0, 3).join(', ')}). Big companies own many addresses and our list is short, so this might be real, but check carefully.`];
      else if (sk === tsk) hit = ['high', `Looks like "${brand.name}" but is spelled with look-alike characters`, `"${uniReg}" is made to look like ${brand.domains[0]}, but some letters are swapped for look-alikes (like 1 for l, 0 for o, or letters from another alphabet).`];
      else if (tokens.length > 1 && tokens.some((t) => t === tok || skeleton(t) === tsk)) hit = ['high', `Puts "${brand.name}" inside an unrelated address`, `The address "${p.reg}" contains "${tok}" plus extra words. Real ${brand.name} links use ${brand.domains[0]}, not addresses like this.`];
      else if (tok.length >= 5 && Math.abs(sk.length - tsk.length) <= 2) {
        const d = editDistance(sk, tsk);
        if (d === 1 || (d === 2 && tsk.length >= 8)) hit = ['high', `Looks like a misspelling of "${brand.name}"`, `"${uniReg}" is only ${d} letter${d > 1 ? 's' : ''} away from ${brand.domains[0]}. Misspelled addresses are a common scam trick (typosquatting).`];
      }
      if (hit) { out.push(f('lookalike', hit[0], hit[1], hit[2], `Do not log in or pay. Go to ${brand.name} by typing ${brand.domains[0]} yourself or using its official app.`, { brand: brand.name })); return out; }
    }
  }
  return out;
}

/** 4. A brand name placed in the subdomain, e.g. paypal.com.secure-login.xyz. */
export function checkBrandInSubdomain(ctx) {
  const { p } = ctx;
  if (!p.reg || ipKind(p.rawHost) || brandForDomain(p.reg) || p.host.length <= p.reg.length) return [];
  const sub = p.hostUnicode.slice(0, p.hostUnicode.length - p.hostUnicode.split('.').slice(-p.reg.split('.').length).join('.').length - 1);
  for (const brand of BRANDS) {
    const official = brand.domains.find((d) => `.${sub}.`.includes(`.${d}.`));
    const parts = sub.split(/[.\-_]/);
    const tok = brand.tokens.find((t) => parts.some((x) => x === t || (t.length >= 5 && skeleton(x) === skeleton(t))));
    if (official || tok) {
      return [f('brand-in-subdomain', official ? 'high' : 'medium', `"${brand.name}" appears at the start, but the site is really ${p.reg}`,
        `The address begins with "${sub}", which makes it look like ${brand.name}. But addresses are read from the end: the real owner is "${p.reg}", which anyone can register.`,
        `Do not log in. Open ${brand.name} by typing ${brand.domains[0]} yourself.`, { brand: brand.name })];
    }
  }
  return [];
}

/** 5. Text before an "@" in the address is ignored by the browser. */
export function checkUserinfo(ctx) {
  const { p } = ctx;
  if (!p.userinfo) return [];
  const looksLikeSite = /[a-z0-9-]+\.[a-z]{2,}/i.test(p.userinfo);
  return [f('userinfo-at', 'high', 'Hidden "@" trick in the address',
    `Everything before the "@" ("${p.userinfo}") is ignored by your browser. The link really goes to "${p.host}".${looksLikeSite ? ' The ignored part was made to look like a real website.' : ''}`,
    'Do not click it. Real companies do not send links like this.')];
}

/** 6. A raw IP address (or disguised number form) instead of a name. */
export function checkIpHost(ctx) {
  const kind = ipKind(ctx.p.rawHost);
  if (!kind) return [];
  if (kind === 'dotted' || kind === 'ipv6') {
    return [f('ip-host', 'medium', 'The link uses a bare number (IP address) instead of a name',
      `"${ctx.p.rawHost}" is a computer's number address. Real companies almost always send links with their name, so a number hides who runs the site.`,
      'Do not enter passwords or card details on a page like this.')];
  }
  return [f('ip-host', 'high', 'The address is a disguised number',
    `"${ctx.p.rawHost}" is an IP address written in a ${kind} form to hide what it is. This has almost no honest use in messages.`,
    'Do not click it.')];
}

/** 7. Known link shorteners: the real destination cannot be seen offline. */
export function checkShortener(ctx) {
  if (!SHORTENERS.has(ctx.p.reg) && !SHORTENERS.has(ctx.p.host)) return [];
  return [f('shortener', 'medium', 'Shortened link: the real destination is hidden',
    `${ctx.p.host} is a link shortener. It forwards you to another address that LinkLens cannot see, because LinkLens never opens links. The final site could be anything.`,
    'Only open it if you trust the sender and were expecting it. When in doubt, ask the sender (by a different channel) where it goes.')];
}

/** 8. Parameters that carry a second address (open redirects). */
export function checkRedirectParam(ctx, analyzeNested) {
  const { p } = ctx;
  const out = [];
  const candidates = [];
  for (const pair of p.query.split('&')) {
    const v = pair.slice(pair.indexOf('=') + 1);
    let dec = v;
    for (let i = 0; i < 3; i++) { try { const n = decodeURIComponent(dec.replace(/\+/g, ' ')); if (n === dec) break; dec = n; } catch { break; } }
    if (/^(https?:)?\/\/[^/]/i.test(dec) || /^www\./i.test(dec)) candidates.push(dec);
  }
  const embedded = /\/(https?:\/\/?.+)$/i.exec(p.path);
  if (embedded) candidates.push(embedded[1].replace(/^(https?:)\/(?!\/)/i, '$1//'));
  for (const raw of candidates.slice(0, 3)) {
    const target = raw.startsWith('//') ? `https:${raw}` : raw;
    const nested = analyzeNested ? analyzeNested(target) : null;
    const nreg = nested ? nested.reg : registrableDomain(parseLink(target).host);
    if (nreg === p.reg) continue; // redirect inside the same site is normal
    const ownBrand = brandForDomain(p.reg);
    if (ownBrand && ownBrand === brandForDomain(nreg)) continue; // e.g. microsoftonline.com -> office.com
    const sev = nested && SEVERITY_RANK[nested.level] >= SEVERITY_RANK.high ? 'high' : 'medium';
    out.push(f('redirect-param', sev, 'A second address is hidden inside this link',
      `This link contains another address, "${nreg || target}", that you may be sent on to. Scammers use trusted sites as a springboard to a bad one. LinkLens checked that hidden address too (see below).`,
      'Judge the link by the hidden address, not the first one.', { nested }));
  }
  return out;
}

/** 9. Dangerous schemes that run code or open local files. */
export function checkScheme(ctx) {
  const s = ctx.p.scheme;
  if (s === 'javascript' || s === 'vbscript') return [f('scheme', 'high', 'This is not a web address: it runs code', `A "${s}:" link runs a program in your browser instead of opening a page.`, 'Never click or paste links that start with this.')];
  if (s === 'data') return [f('scheme', 'high', 'A whole page is packed inside the link', 'A "data:" link carries a hidden page inside itself, often a fake login form. It has no real website behind it.', 'Do not open it or type anything into it.')];
  if (s === 'file') return [f('scheme', 'high', 'Link to a file on a computer or network share', 'A "file:" link opens a file directly, which can be used to leak your login details or run something.', 'Do not open it unless your own IT team sent it.')];
  return [];
}

/** 10. Heavy or pointless percent-encoding used to hide text. */
export function checkEncoding(ctx) {
  const { p } = ctx;
  if (/%[0-9a-f]{2}/i.test(p.rawHost)) return [f('encoding', 'high', 'The website name itself is scrambled with codes', `The name part of the address uses "%" codes to hide what it says. It decodes to "${p.host}".`, 'Do not click it.')];
  const tail = `${p.path}?${p.query}`;
  const codes = tail.match(/%[0-9a-f]{2}/gi) || [];
  const plain = codes.filter((c) => /[a-z0-9.]/i.test(String.fromCharCode(parseInt(c.slice(1), 16)))).length;
  if (plain >= 4 || (codes.length >= 15 && (codes.length * 3) / tail.length > 0.5)) {
    return [f('encoding', 'medium', 'Parts of the address are hidden behind codes',
      `${plain >= 4 ? `${plain} ordinary letters or numbers are written as "%" codes, which has no normal reason except to hide words from filters and people.` : `Most of the address is written as "%" codes (${codes.length} of them), which makes it hard to read.`}`,
      'Be suspicious: honest links rarely need to hide plain letters.')];
  }
  return [];
}

const RISKY_EXT = /\.(exe|scr|msi|bat|cmd|com|pif|vbs|vbe|js|jse|wsf|hta|jar|apk|xapk|ps1|lnk|iso|img|dmg|pkg|reg|cpl|msix|appx)$/i;
/** 11. The link downloads a program or app. */
export function checkDownload(ctx) {
  let path = ctx.p.path;
  try { path = decodeURIComponent(path); } catch { /* keep */ }
  const name = path.split('/').pop() || '';
  if (!RISKY_EXT.test(name) || (/\.com$/i.test(name) && !name.includes('.', 0))) return [];
  const double = /\.(pdf|docx?|xlsx?|jpe?g|png|txt|zip|mp4)\.[a-z0-9]+$/i.test(name);
  return [f('download', double ? 'high' : 'medium', double ? 'A program disguised as a document' : 'This link downloads a program or app',
    double ? `"${name}" pretends to be a document but really ends in a program type. Opening it could install harmful software.` : `"${name}" is a program or app file. Installing software from a message link is a common way phones and computers get infected.`,
    'Do not download it. Get apps only from the official app store or the maker\'s own website.')];
}

const LOGINISH = /(log[-_]?in|sign[-_]?in|verify|verification|account|password|passwd|banking|wallet|secure|update|confirm|auth|payment|billing)/i;
/** 12. A login-looking page over plain HTTP. */
export function checkInsecureLogin(ctx) {
  const { p } = ctx;
  if (p.scheme !== 'http' || p.assumedScheme || !LOGINISH.test(`${p.path}?${p.query}`)) return [];
  return [f('insecure-login', 'medium', 'Login or payment page without encryption',
    'This looks like a page for logging in, verifying, or paying, but it uses "http" without the "s". Real banks and shops always use https for this.',
    'Never type a password or card number on this page.')];
}

export const CHECKS = [checkScheme, checkTextMismatch, checkUserinfo, checkIpHost, checkLookalike, checkBrandInSubdomain, checkShortener, checkRedirectParam, checkEncoding, checkDownload, checkInsecureLogin, checkRegistrableDomain];
