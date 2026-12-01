// PARTIAL public-suffix list. The real list (publicsuffix.org) has ~10,000 entries;
// LinkLens embeds a small hand-picked subset so it works offline with no download.
// Unknown endings fall back to the PSL default rule: the last label is the suffix.
export const SUFFIXES = new Set([
  // generic
  'com', 'net', 'org', 'edu', 'gov', 'mil', 'int', 'info', 'biz', 'io', 'co', 'ai', 'app', 'dev', 'me', 'tv',
  'xyz', 'top', 'online', 'site', 'shop', 'store', 'live', 'click', 'link', 'icu', 'vip', 'buzz', 'cfd', 'sbs',
  'support', 'help', 'services', 'email', 'cloud', 'page', 'tech', 'website', 'space', 'fun', 'mobi', 'cc', 'ly',
  'gl', 'gd', 'at', 'id', 'in', 'to', 'gy', 'is', 'ws',
  // country codes and common second levels
  'us', 'uk', 'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'me.uk', 'ca', 'de', 'fr', 'es', 'it', 'nl', 'be', 'ch', 'se',
  'no', 'dk', 'fi', 'pl', 'pt', 'ie', 'ru', 'cn', 'com.cn', 'jp', 'co.jp', 'kr', 'co.kr', 'au', 'com.au', 'net.au',
  'org.au', 'nz', 'co.nz', 'br', 'com.br', 'mx', 'com.mx', 'ar', 'com.ar', 'co.in', 'ac.in', 'gov.in', 'sg',
  'com.sg', 'hk', 'com.hk', 'za', 'co.za', 'ng', 'com.ng', 'ke', 'co.ke', 'tr', 'com.tr', 'eu', 'asia', 'tk', 'ml',
  'ga', 'cf', 'gq', 'su',
  // reserved for documentation and testing (RFC 2606), used by the built-in examples
  'example', 'test', 'invalid',
  // a few "private" suffixes where anyone can get a subdomain
  'github.io', 'gitlab.io', 'blogspot.com', 'herokuapp.com', 'appspot.com', 'web.app', 'firebaseapp.com',
  'pages.dev', 'workers.dev', 'netlify.app', 'vercel.app', 'azurewebsites.net', 'cloudfront.net',
  's3.amazonaws.com', 'glitch.me', 'repl.co', 'ngrok.io', 'ngrok-free.app', 'weebly.com', 'wixsite.com',
  'square.site', 'myshopify.com', 'r2.dev',
]);

/** Public suffix of a hostname (longest match in the subset, else last label). */
export function publicSuffix(host) {
  const labels = host.split('.');
  for (let i = 0; i < labels.length; i++) {
    const candidate = labels.slice(i).join('.');
    if (SUFFIXES.has(candidate)) return candidate;
  }
  return labels[labels.length - 1];
}

/** Registrable domain ("eTLD+1"): the part someone actually bought, e.g. secure-login.xyz. */
export function registrableDomain(host) {
  if (!host) return '';
  const suffix = publicSuffix(host);
  if (suffix === host) return host;
  const rest = host.slice(0, host.length - suffix.length - 1).split('.');
  return `${rest[rest.length - 1]}.${suffix}`;
}
