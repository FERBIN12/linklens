import test from 'node:test';
import assert from 'node:assert/strict';
import { domainToUnicode } from 'node:url';
import { decodePunycode, hostToUnicode } from '../src/punycode.js';
import { registrableDomain } from '../src/psl.js';
import { skeleton, editDistance } from '../src/brands.js';
import { parseLink, extractLinks, ipKind } from '../src/url.js';
import * as C from '../src/checks.js';
import { analyzeUrl, analyzeText, isFlagged } from '../src/analyze.js';

const ctx = (url, display = '') => ({ p: parseLink(url), display, depth: 0 });
const ids = (fs) => fs.map((x) => x.id);
const sev = (fs) => fs.map((x) => x.severity);

test('punycode decoder matches Node for sample labels', () => {
  for (const d of ['xn--pypal-4ve.com', 'xn--mnchen-3ya.de', 'xn--pple-43d.com', 'xn--fiqs8s.cn', 'xn--80ak6aa92e.com']) {
    assert.equal(hostToUnicode(d), domainToUnicode(d), d);
  }
  assert.throws(() => decodePunycode('99999999999!'));
});

test('registrable domain uses the partial suffix list', () => {
  assert.equal(registrableDomain('paypal.com.secure-login.xyz'), 'secure-login.xyz');
  assert.equal(registrableDomain('www.bbc.co.uk'), 'bbc.co.uk');
  assert.equal(registrableDomain('someone.github.io'), 'someone.github.io');
  assert.equal(registrableDomain('a.b.unknowntld'), 'b.unknowntld');
  const fs = C.checkRegistrableDomain(ctx('https://login.paypal.com/x'));
  assert.equal(fs[0].id, 'real-domain'); assert.equal(fs[0].severity, 'info'); assert.equal(fs[0].reg, 'paypal.com');
});

test('skeleton and edit distance', () => {
  assert.equal(skeleton('paypa1'), skeleton('paypal'));
  assert.equal(skeleton('rnicrosoft'), skeleton('microsoft'));
  assert.equal(skeleton('аpple'), 'apple'); // Cyrillic a
  assert.equal(editDistance('amazon', 'amazom'), 1);
  assert.equal(editDistance('coinbsae', 'coinbase'), 2);
});

test('text-mismatch: shown site differs from real destination', () => {
  assert.deepEqual(ids(C.checkTextMismatch(ctx('https://evil.example/x', 'https://www.paypal.com'))), ['text-mismatch']);
  assert.deepEqual(C.checkTextMismatch(ctx('https://www.paypal.com/x', 'paypal.com')), []);
  assert.deepEqual(C.checkTextMismatch(ctx('https://evil.example/x', 'Click here')), []);
});

test('lookalike: typos, homoglyphs, punycode, brand + extra words', () => {
  assert.deepEqual(sev(C.checkLookalike(ctx('https://paypa1.com'))), ['high']);
  assert.deepEqual(sev(C.checkLookalike(ctx('https://arnazon.com'))), ['high']);
  assert.ok(ids(C.checkLookalike(ctx('https://xn--pypal-4ve.com'))).includes('punycode'));
  assert.ok(sev(C.checkLookalike(ctx('https://xn--pypal-4ve.com'))).every((s) => s === 'high'));
  assert.deepEqual(sev(C.checkLookalike(ctx('https://usps-redelivery.example'))), ['high']);
  assert.deepEqual(sev(C.checkLookalike(ctx('https://paypal.xyz'))), ['medium']);
  assert.deepEqual(C.checkLookalike(ctx('https://www.paypal.com')), []);
  assert.deepEqual(C.checkLookalike(ctx('https://www.wikipedia.org')), []);
  assert.deepEqual(sev(C.checkLookalike(ctx('https://xn--mnchen-3ya.de'))), ['low']); // legit IDN, single script
});

test('brand-in-subdomain', () => {
  assert.deepEqual(sev(C.checkBrandInSubdomain(ctx('https://paypal.com.secure-login.xyz/'))), ['high']);
  assert.deepEqual(sev(C.checkBrandInSubdomain(ctx('https://usps.parcel-fee.top/'))), ['medium']);
  assert.deepEqual(C.checkBrandInSubdomain(ctx('https://login.microsoftonline.com/')), []);
});

test('userinfo @ trick', () => {
  assert.deepEqual(ids(C.checkUserinfo(ctx('http://www.paypal.com@198.51.100.7/'))), ['userinfo-at']);
  assert.equal(parseLink('http://www.paypal.com@198.51.100.7/').host, '198.51.100.7');
  assert.deepEqual(C.checkUserinfo(ctx('https://example.com/a@b')), []);
});

test('IP hosts including hex, decimal and octal forms', () => {
  assert.equal(ipKind('192.0.2.1'), 'dotted');
  assert.equal(ipKind('0xC0000201'), 'hex');
  assert.equal(ipKind('3221225985'), 'decimal');
  assert.equal(ipKind('0300.0000.0002.0001'), 'octal');
  assert.equal(ipKind('example.com'), null);
  assert.deepEqual(sev(C.checkIpHost(ctx('http://192.0.2.1/'))), ['medium']);
  assert.deepEqual(sev(C.checkIpHost(ctx('http://3221225985/'))), ['high']);
});

test('shorteners say the destination cannot be seen', () => {
  const fs = C.checkShortener(ctx('https://bit.ly/abc'));
  assert.equal(fs[0].id, 'shortener'); assert.match(fs[0].explain, /cannot see/);
  assert.deepEqual(C.checkShortener(ctx('https://example.com/bit.ly')), []);
});

test('redirect parameter is decoded and analysed recursively', () => {
  const r = analyzeUrl('https://www.google.com/url?q=https%3A%2F%2Fpaypa1.com%2Flogin');
  const fnd = r.findings.find((x) => x.id === 'redirect-param');
  assert.equal(fnd.severity, 'high');
  assert.equal(fnd.nested.reg, 'paypa1.com');
  assert.ok(fnd.nested.findings.some((x) => x.id === 'lookalike'));
  assert.deepEqual(C.checkRedirectParam(ctx('https://accounts.google.com/x?continue=https://mail.google.com/'), null), []);
  assert.deepEqual(C.checkRedirectParam(ctx('https://login.microsoftonline.com/x?redirect_uri=https%3A%2F%2Fwww.office.com'), null), []);
  // nesting is bounded
  let u = 'https://end.example/';
  for (let i = 0; i < 8; i++) u = `https://hop${i}.example/r?u=${encodeURIComponent(u)}`;
  assert.ok(analyzeUrl(u));
});

test('dangerous schemes', () => {
  for (const u of ['javascript:alert(1)', 'data:text/html,<b>x</b>', 'file:///etc/passwd', 'vbscript:x']) {
    assert.deepEqual(sev(C.checkScheme(ctx(u))), ['high'], u);
  }
  assert.deepEqual(C.checkScheme(ctx('https://example.com')), []);
});

test('percent-encoding', () => {
  assert.deepEqual(sev(C.checkEncoding(ctx('https://pay%70al.example/'))), ['high']);
  assert.deepEqual(sev(C.checkEncoding(ctx('https://a.example/%6c%6f%67%69%6e'))), ['medium']);
  assert.deepEqual(C.checkEncoding(ctx('https://www.google.com/search?q=hello%20world%3F')), []);
});

test('risky downloads and double extensions', () => {
  assert.deepEqual(sev(C.checkDownload(ctx('https://a.example/app.apk'))), ['medium']);
  assert.deepEqual(sev(C.checkDownload(ctx('https://a.example/Invoice.pdf.exe'))), ['high']);
  assert.deepEqual(C.checkDownload(ctx('https://a.example/report.pdf')), []);
});

test('non-HTTPS login-like page', () => {
  assert.deepEqual(ids(C.checkInsecureLogin(ctx('http://a.example/login'))), ['insecure-login']);
  assert.deepEqual(C.checkInsecureLogin(ctx('https://a.example/login')), []);
  assert.deepEqual(C.checkInsecureLogin(ctx('http://a.example/news')), []);
});

test('extracts links from text, HTML and markdown', () => {
  const links = extractLinks('Pay now: usps-fee.example/pay. <a href="https://x.example/">paypal.com</a> [Bank](https://y.example) https://z.example/a.');
  const urls = links.map((l) => l.url);
  assert.ok(urls.includes('https://x.example/'));
  assert.ok(urls.includes('https://y.example'));
  assert.ok(urls.includes('https://z.example/a'));
  assert.ok(urls.includes('usps-fee.example/pay'));
  assert.equal(links.find((l) => l.url === 'https://x.example/').display, 'paypal.com');
  assert.deepEqual(extractLinks('no links here, e.g. nothing.'), []);
});

test('verdict wording never claims safety', () => {
  const ok = analyzeText('See https://www.wikipedia.org/');
  assert.equal(ok.level, 'info');
  assert.match(ok.verdict.advice, /does not prove it is safe/);
  const bad = analyzeText('Your package is held: https://usps.parcel-fee.top/pay');
  assert.ok(isFlagged(bad));
  for (const v of [ok, bad]) assert.doesNotMatch(`${v.verdict.label} ${v.verdict.advice}`.replace('does not prove it is safe', ''), /safe/i);
});
