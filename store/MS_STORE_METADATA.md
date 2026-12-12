# AnswerRankly — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **AnswerRankly**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | AnswerRankly — Local-first AEO visibility tracker for AI search answers |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($12.99 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/answerrankly-lx/ |
| Web manifest URL | https://lm203688.github.io/answerrankly-lx/manifest.webmanifest |
| Package name | com.lxstudio.answerrankly |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/answerrankly-lx/ |

## Short description (72 chars, limit 100)

> Local-first AEO visibility tracker for AI search answers

## Long description

Track whether your brand is mentioned in AI search answers - ChatGPT, Perplexity, Gemini, Claude and others - by pasting the answer you got. Record the engine, your question, whether your brand was cited, and any snippet, then see your mention rate and breakdowns locally. All data stays on your device. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. v1 is a manual tracker: you paste the AI answer you saw and record whether your brand was cited. It does not crawl, scrape or automate any AI engine, and it does not run a background service.

**Free** — no account, no sign-up:
- Track 1 brand and up to 30 checks, with mention-rate statistics

**Pro (one-time, via Paddle)**: Unlimited brand tracking, unlimited checks, CSV export and multi-engine breakdowns ($12.99 once).

**FAQ**

- **Where is my tracking data stored?** On your device in IndexedDB. Nothing is uploaded, and the app works offline.
- **Does AnswerRankly crawl AI engines for me?** No. v1 is a manual tracker: you paste the AI answer you saw and record whether your brand was cited. It does not crawl, scrape or automate any AI engine, and it does not run a background service.
- **Is this a full AEO platform?** No. v1 is a local-first visibility workbook for your own checks. It gives you mention-rate statistics and breakdowns; it does not replace a B2B AEO platform with automated monitoring, which needs a backend.
- **Is there a free version?** Yes - 1 brand and up to 30 checks are free. Pro removes the limits and adds multi-brand tracking and CSV export.
- **How much is Pro?** $12.99 one-time, no subscription.

## Keywords (8)

aeo, answer engine optimization, ai search visibility, brand mention, chatgpt mentions, perplexity mentions, ai visibility tracker, local

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Log a check: engine (ChatGPT, Perplexity, Gemini, Claude, other), question and whether your brand was cited |
| `screenshots/02-shot2.png` | Optional snippet and link from the answer you saw |
| `screenshots/03-shot3.png` | Mention rate and total checks across all engines and brands |
| `screenshots/04-shot4.png` | Breakdown by engine, brand and month (SVG trend) |
| `screenshots/05-shot5.png` | Multi-brand tracking and CSV export (Pro) |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/answerrankly-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/answerrankly-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/answerrankly-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
