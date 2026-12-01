// Small curated list of brands that scam messages commonly impersonate.
// "domains" are official registrable domains we know of; brands own many more, so the list is partial.
export const BRANDS = [
  { name: 'PayPal', tokens: ['paypal'], domains: ['paypal.com', 'paypal.me', 'paypalobjects.com'] },
  { name: 'Apple', tokens: ['apple', 'icloud', 'appleid'], domains: ['apple.com', 'icloud.com', 'apple.co'] },
  { name: 'Google', tokens: ['google', 'gmail'], domains: ['google.com', 'gmail.com', 'youtube.com', 'goo.gl', 'googleusercontent.com', 'gstatic.com', 'google.co.uk', 'google.de', 'google-analytics.com', 'googleapis.com'] },
  { name: 'Microsoft', tokens: ['microsoft', 'outlook', 'office365', 'onedrive', 'hotmail'], domains: ['microsoft.com', 'live.com', 'outlook.com', 'office.com', 'microsoftonline.com', 'office365.com', 'hotmail.com', 'onedrive.com', 'sharepoint.com', 'bing.com', 'msn.com'] },
  { name: 'Amazon', tokens: ['amazon'], domains: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.ca', 'amazon.in', 'amazonaws.com', 'amazon-adsystem.com', 'amzn.to', 'primevideo.com'] },
  { name: 'Netflix', tokens: ['netflix'], domains: ['netflix.com', 'nflxext.com'] },
  { name: 'Facebook', tokens: ['facebook'], domains: ['facebook.com', 'fb.com', 'fb.me', 'meta.com'] },
  { name: 'Instagram', tokens: ['instagram'], domains: ['instagram.com'] },
  { name: 'WhatsApp', tokens: ['whatsapp'], domains: ['whatsapp.com', 'wa.me'] },
  { name: 'Chase', tokens: ['chase'], domains: ['chase.com', 'jpmorganchase.com'] },
  { name: 'Bank of America', tokens: ['bankofamerica', 'bofa'], domains: ['bankofamerica.com', 'bofa.com'] },
  { name: 'Wells Fargo', tokens: ['wellsfargo'], domains: ['wellsfargo.com'] },
  { name: 'Citi', tokens: ['citibank'], domains: ['citi.com', 'citibank.com'] },
  { name: 'Capital One', tokens: ['capitalone'], domains: ['capitalone.com'] },
  { name: 'American Express', tokens: ['americanexpress', 'amex'], domains: ['americanexpress.com', 'aexp.com'] },
  { name: 'USPS', tokens: ['usps'], domains: ['usps.com', 'usps.gov'] },
  { name: 'UPS', tokens: ['ups'], domains: ['ups.com'] },
  { name: 'FedEx', tokens: ['fedex'], domains: ['fedex.com'] },
  { name: 'DHL', tokens: ['dhl'], domains: ['dhl.com', 'dhl.de'] },
  { name: 'Royal Mail', tokens: ['royalmail'], domains: ['royalmail.com', 'royalmail.co.uk'] },
  { name: 'IRS', tokens: ['irs'], domains: ['irs.gov'] },
  { name: 'Coinbase', tokens: ['coinbase'], domains: ['coinbase.com'] },
  { name: 'Binance', tokens: ['binance'], domains: ['binance.com'] },
  { name: 'MetaMask', tokens: ['metamask'], domains: ['metamask.io'] },
  { name: 'Steam', tokens: ['steampowered', 'steamcommunity'], domains: ['steampowered.com', 'steamcommunity.com'] },
  { name: 'Roblox', tokens: ['roblox'], domains: ['roblox.com'] },
  { name: 'Discord', tokens: ['discord'], domains: ['discord.com', 'discord.gg', 'discordapp.com'] },
  { name: 'LinkedIn', tokens: ['linkedin'], domains: ['linkedin.com', 'lnkd.in'] },
  { name: 'X / Twitter', tokens: ['twitter'], domains: ['twitter.com', 'x.com', 't.co'] },
  { name: 'TikTok', tokens: ['tiktok'], domains: ['tiktok.com'] },
  { name: 'Spotify', tokens: ['spotify'], domains: ['spotify.com'] },
  { name: 'Adobe', tokens: ['adobe'], domains: ['adobe.com'] },
  { name: 'Dropbox', tokens: ['dropbox'], domains: ['dropbox.com'] },
  { name: 'DocuSign', tokens: ['docusign'], domains: ['docusign.com', 'docusign.net'] },
  { name: 'eBay', tokens: ['ebay'], domains: ['ebay.com', 'ebay.co.uk', 'ebay.de'] },
  { name: 'Walmart', tokens: ['walmart'], domains: ['walmart.com'] },
  { name: 'Costco', tokens: ['costco'], domains: ['costco.com'] },
  { name: 'Venmo', tokens: ['venmo'], domains: ['venmo.com'] },
  { name: 'Zelle', tokens: ['zelle', 'zellepay'], domains: ['zellepay.com', 'zelle.com'] },
  { name: 'Cash App', tokens: ['cashapp'], domains: ['cash.app', 'cash.me', 'squareup.com'] },
  { name: 'Verizon', tokens: ['verizon'], domains: ['verizon.com', 'verizonwireless.com'] },
  { name: 'T-Mobile', tokens: ['tmobile'], domains: ['t-mobile.com'] },
  { name: 'Yahoo', tokens: ['yahoo'], domains: ['yahoo.com'] },
  { name: 'Steam (Valve)', tokens: ['valve'], domains: ['valvesoftware.com'] },
];

/** Characters that look alike. Maps to a plain Latin "skeleton" (partial, inspired by Unicode confusables). */
const CONFUSABLE = {
  // Cyrillic
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ԁ': 'd', 'ѕ': 's',
  'ӏ': 'l', 'һ': 'h', 'ԛ': 'q', 'ԝ': 'w', 'к': 'k', 'м': 'm', 'н': 'h', 'т': 't', 'в': 'b', 'ь': 'b',
  // Greek
  'α': 'a', 'ο': 'o', 'ρ': 'p', 'ν': 'v', 'ι': 'i', 'κ': 'k', 'τ': 't', 'υ': 'u', 'ε': 'e', 'χ': 'x',
  // Latin look-alikes and accents
  'ɡ': 'g', 'ı': 'i', 'ł': 'l', 'ß': 'ss', 'à': 'a', 'á': 'a', 'â': 'a', 'ä': 'a', 'å': 'a', 'ã': 'a',
  'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e', 'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i', 'ò': 'o', 'ó': 'o', 'ô': 'o',
  'ö': 'o', 'õ': 'o', 'ø': 'o', 'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u', 'ñ': 'n', 'ç': 'c', 'ý': 'y', 'ÿ': 'y',
  // digits that pass for letters
  '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b',
  // the letters i and l are swapped by scammers ("paypai") so fold them together
  'i': 'l', '|': 'l',
};

/** Skeleton used to compare look-alike strings: confusables folded, "rn" read as "m", "vv" as "w". */
export function skeleton(s) {
  let out = '';
  for (const ch of s.toLowerCase().normalize('NFC')) out += CONFUSABLE[ch] ?? ch;
  return out.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/-/g, '');
}

/** Classic Levenshtein distance (small strings only). */
export function editDistance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

export function brandForDomain(reg) {
  return BRANDS.find((b) => b.domains.includes(reg)) || null;
}

/** Scripts used in a label, for spotting mixed alphabets (Latin + Cyrillic in one name). */
export function scriptsOf(label) {
  const s = new Set();
  for (const ch of label) {
    if (/\p{Script=Latin}/u.test(ch)) s.add('Latin');
    else if (/\p{Script=Cyrillic}/u.test(ch)) s.add('Cyrillic');
    else if (/\p{Script=Greek}/u.test(ch)) s.add('Greek');
    else if (/\p{L}/u.test(ch)) s.add('Other');
  }
  return s;
}
