# LinkLens

**See where a link really goes, before you tap it.** Paste a suspicious link, or a whole text message or email, and LinkLens explains in plain language where each link really leads and which warning signs it has. It runs entirely in your browser: it never opens, visits or sends the link anywhere.

![LinkLens explaining a link hidden inside another link](docs/img/redirect-result.png)

## The problem

Your grandmother gets a text: *"USPS: your package is on hold, update your address within 12 hours"* with a link. A student gets an email saying their bank account is locked. The link *looks* official, and the only "check" most people know is to tap it and see. Reading a web address correctly (which part is the real owner? what is that `@` doing? is that an `l` or a `1`?) is a skill most people were never taught.

LinkLens is for that moment: the person who is unsure, or the family member helping them. It reads the address the way a careful expert would, and says what it found in plain words, with what to do next.

## Example of the safer outcome

The message *"Your package is on hold. Update within 12 hours: https://usps.com.parcel-redelivery.example/update"* starts with `usps.com`, so it looks real. LinkLens shows **Goes to: usps.com.parcel-redelivery.example** with the real owner highlighted, and explains: *"The address begins with usps.com, which makes it look like USPS. But addresses are read from the end: the real owner is parcel-redelivery.example, which anyone can register. Do not log in. Open USPS by typing usps.com yourself."* Instead of tapping and typing a card number, the person closes the message.

![Phone-width result for a package text](docs/img/mobile-package-text.png)

## How it works

1. **Extract** every link from the pasted text: plain URLs, bare domains (`parcel-help.example/pay`), HTML `<a href>` links and markdown links. For HTML/markdown it keeps the visible text too.
2. **Parse** each link offline, keeping the raw host (the browser's own parser silently rewrites tricks like decimal IPs, which we want to show).
3. **Run 12 small checks.** Each is a pure function returning findings with a severity, a title, a plain explanation and what to do:
   - shown text vs real domain mismatch (`<a href="evil">paypal.com</a>`)
   - registrable domain ("who actually owns this"), using an embedded **partial** public-suffix list
   - look-alikes of ~45 commonly impersonated brands: edit distance, a look-alike character "skeleton" (`paypa1`, `rnicrosoft`, Cyrillic letters), and decoding of `xn--` punycode with a small hand-written decoder
   - brand placed in the subdomain (`paypal.com.secure-login.xyz`)
   - the userinfo `@` trick (`https://www.paypal.com@198.51.100.7/`)
   - raw IP hosts, and disguised hex / decimal / octal IPs
   - known link shorteners (it says plainly that the destination cannot be seen offline)
   - redirect parameters carrying a second address, decoded and analysed recursively (bounded depth)
   - `javascript:`, `data:`, `file:`, `vbscript:` links
   - heavy or pointless percent-encoding (`%70%61%79` for "pay")
   - risky downloads (`.apk`, `.exe`, double extensions like `.pdf.exe`)
   - login or payment pages over plain `http`
4. **Word the verdict carefully.** The result is "Strong warning signs found", "Warning signs found" or "No warning signs found, which does not prove it is safe". LinkLens never says a link is safe.

Responsible design: no network requests at all (a Content-Security-Policy with `connect-src 'none'` enforces it), no cookies, no storage, no analytics; pasted text is rendered only as text, never as HTML. Accessible: semantic HTML, labelled input, full keyboard use (Ctrl+Enter to check), results in an `aria-live` region, severity shown with words and icons and not only color, high-contrast colors, works at phone width.

## Evaluation (numbers from real runs)

`node tools/eval.mjs` runs every check over hand-built, labeled synthetic sets and writes [docs/EVAL.md](docs/EVAL.md). Benign entries are real-shaped addresses of well-known sites; malicious entries copy scam patterns on made-up domains (no live phishing links).

| Set | Detection (malicious flagged) | False positives (benign flagged) |
|---|---|---|
| Development set (used for tuning) | 82/82 = 100.0% | 3/85 = 3.5% |
| Held-out set (written before tuning) | 20/20 = 100.0% | 0/20 = 0.0% |

On its first run the held-out set had 1 false positive (a Microsoft sign-in link redirecting to another official Microsoft domain); that was fixed and is documented in EVAL.md. The 3 development false positives are deliberately hard real cases that LinkLens still flags (see below). The same person wrote the checks and the test sets, so these numbers show the checks work as designed; they are **not** an estimate of real-world accuracy.

## Limitations (honest)

- **It reads the address, not the page.** A scam hosted on a real, trusted site (a shared document, a form builder) shows no warning signs.
- **Shortened links stay a mystery.** LinkLens never opens links, so it cannot see where `bit.ly` or `tinyurl.com` lead. It says so instead of guessing.
- **The brand list is small** (about 45 brands) and each brand's list of official domains is partial, so a brand's real secondary site (for example `paypal-community.com`) is flagged as a look-alike, and a copy of a brand not on the list is missed.
- **False alarms on some real links:** a brand word in an unrelated subdomain (`apple.stackexchange.com`) and real installer downloads (`python.org/.../python-amd64.exe`) get a warning.
- **Partial public-suffix list:** unusual domain endings fall back to "last label is the ending", which can misjudge the real owner.
- **Not a replacement** for your browser's Safe Browsing protection, your email provider's filters, or your bank's advice.

## Run it (3 commands)

```sh
python3 -m http.server 8000    # then open http://localhost:8000
node --test                    # unit tests for every check
node tools/eval.mjs            # evaluation, rewrites docs/EVAL.md
```

No build step and no dependencies: plain HTML, CSS and JavaScript modules (Node 18+ for the tests).

## Project layout

- `index.html`, `style.css`, `src/app.js`: the page
- `src/url.js`: link extraction and offline parsing; `src/checks.js`: the checks; `src/analyze.js`: verdicts
- `src/punycode.js`, `src/psl.js`, `src/brands.js`: punycode decoder, partial suffix list, brand list and look-alike skeleton
- `src/examples.js`: 7 made-up example messages
- `tests/`: unit tests; `tools/`: eval script and the two labeled sets

## Credits

- Idea of the "skeleton" comparison follows Unicode Technical Standard #39 (confusable detection); the small mapping here is hand-written and partial.
- Punycode decoding follows RFC 3492; the decoder is written from the RFC for this project (Node's built-in converter is used only in a unit test to check it).
- The domain-ending list is a small hand-picked subset inspired by the Public Suffix List (publicsuffix.org).
- Example domains use the reserved `.example` / `.test` endings (RFC 2606) and documentation IP ranges (RFC 5737) wherever possible.
- Brand names belong to their owners and are used only to warn about impersonation.

## AI disclosure

Built with Claude Code (Anthropic's AI coding agent) running as Ferbin's hackathon agent: Ferbin set the goal and the ground rules; Claude Code picked the idea, wrote the code, and checked every number by running it. All code was written during SafeSpace Hacks (Dec 2026).

## License

MIT, see [LICENSE](LICENSE).
