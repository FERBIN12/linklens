// Minimal RFC 3492 punycode decoder (decode only), written for LinkLens.
const BASE = 36, T_MIN = 1, T_MAX = 26, SKEW = 38, DAMP = 700, INITIAL_BIAS = 72, INITIAL_N = 128;

function adapt(delta, numPoints, firstTime) {
  delta = firstTime ? Math.floor(delta / DAMP) : delta >> 1;
  delta += Math.floor(delta / numPoints);
  let k = 0;
  while (delta > ((BASE - T_MIN) * T_MAX) >> 1) {
    delta = Math.floor(delta / (BASE - T_MIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - T_MIN + 1) * delta) / (delta + SKEW));
}

function digitValue(cp) {
  if (cp >= 48 && cp < 58) return cp - 22; // 0-9 -> 26-35
  if (cp >= 65 && cp < 91) return cp - 65; // A-Z
  if (cp >= 97 && cp < 123) return cp - 97; // a-z
  return BASE;
}

/** Decode a punycode string (without the "xn--" prefix). Throws on invalid input. */
export function decodePunycode(input) {
  const output = [];
  let basic = input.lastIndexOf('-');
  if (basic < 0) basic = 0;
  for (let j = 0; j < basic; j++) {
    const c = input.charCodeAt(j);
    if (c >= 128) throw new Error('invalid punycode');
    output.push(c);
  }
  let n = INITIAL_N, bias = INITIAL_BIAS, i = 0;
  for (let idx = basic > 0 ? basic + 1 : 0; idx < input.length;) {
    const oldi = i;
    let w = 1;
    for (let k = BASE; ; k += BASE) {
      if (idx >= input.length) throw new Error('invalid punycode');
      const digit = digitValue(input.charCodeAt(idx++));
      if (digit >= BASE) throw new Error('invalid punycode');
      i += digit * w;
      const t = k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias;
      if (digit < t) break;
      w *= BASE - t;
    }
    const len = output.length + 1;
    bias = adapt(i - oldi, len, oldi === 0);
    n += Math.floor(i / len);
    i %= len;
    if (n > 0x10ffff) throw new Error('invalid punycode');
    output.splice(i++, 0, n);
  }
  return String.fromCodePoint(...output);
}

/** Turn every "xn--" label of a hostname into Unicode. Labels that fail to decode are kept as-is. */
export function hostToUnicode(host) {
  return host.split('.').map((label) => {
    if (!/^xn--/i.test(label)) return label;
    try { return decodePunycode(label.slice(4).toLowerCase()); } catch { return label; }
  }).join('.');
}
