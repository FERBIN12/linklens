# LinkLens evaluation

Command: `node tools/eval.mjs` (regenerates this file). Run on 2026-12-01 with Node v24.22.3.

All URLs are synthetic and labeled by hand. Benign URLs are real-shaped addresses of well-known sites.
Malicious URLs copy common scam patterns but use made-up domains (`.example`, `.test`, or clearly fake names); none is a live phishing link.
"Flagged" means the overall level for the link is medium or high. Shortened links are labeled "unknown", because offline nobody can tell where they go; they are counted separately.

These are small hand-made sets, so the numbers show the checks work as designed, not how LinkLens performs on real-world scam traffic.

## Honest notes

- The same author wrote the checks and both sets, so high scores are expected and are not a real-world accuracy estimate.
- First eval run (before any tuning): development set 82/82 detected, 0/82 false positives; held-out set 20/20 detected, **1/20 false positive**
  (a Microsoft sign-in link whose `redirect_uri` points to office.com, another official Microsoft domain).
- One fix was made after that run: a redirect between two official domains of the same brand on our list is no longer flagged.
  Afterwards 3 deliberately hard benign URLs were added to the development set (a brand word in a subdomain, a real installer download, a real brand-run site on a domain not in our list). They stay flagged and are reported as false positives below, because that is what LinkLens really does with them.
  The held-out set itself was not changed. The held-out numbers below are therefore no longer fully "unseen" for that one case.

### Development set (used for tuning) (173 URLs)

| Metric | Value |
|---|---|
| Detection rate (malicious flagged at medium or high) | 82/82 = 100.0% |
| False-positive rate (benign flagged at medium or high) | 3/85 = 3.5% |
| Shortened links told "destination hidden" | 6/6 |

| Check (expected to fire) | Fired | Rate |
|---|---|---|
| brand-in-subdomain | 7/7 | 100.0% |
| download | 6/6 | 100.0% |
| encoding | 3/3 | 100.0% |
| insecure-login | 3/3 | 100.0% |
| ip-host | 6/6 | 100.0% |
| lookalike | 41/41 | 100.0% |
| redirect-param | 5/5 | 100.0% |
| scheme | 4/4 | 100.0% |
| shortener | 6/6 | 100.0% |
| text-mismatch | 4/4 | 100.0% |
| userinfo-at | 3/3 | 100.0% |

Missed malicious: none

False positives: 
- `https://apple.stackexchange.com/questions/1 -> brand-in-subdomain`
- `https://www.python.org/ftp/python/3.13.0/python-3.13.0-amd64.exe -> download`
- `https://www.paypal-community.com/t5/About-Business/bd-p/12 -> lookalike`

### Held-out set (written before tuning, never tuned on) (40 URLs)

| Metric | Value |
|---|---|
| Detection rate (malicious flagged at medium or high) | 20/20 = 100.0% |
| False-positive rate (benign flagged at medium or high) | 0/20 = 0.0% |

| Check (expected to fire) | Fired | Rate |
|---|---|---|
| brand-in-subdomain | 2/2 | 100.0% |
| download | 2/2 | 100.0% |
| encoding | 1/1 | 100.0% |
| insecure-login | 1/1 | 100.0% |
| ip-host | 2/2 | 100.0% |
| lookalike | 5/5 | 100.0% |
| redirect-param | 2/2 | 100.0% |
| scheme | 2/2 | 100.0% |
| shortener | 1/1 | 100.0% |
| text-mismatch | 1/1 | 100.0% |
| userinfo-at | 1/1 | 100.0% |

Missed malicious: none

False positives: none
