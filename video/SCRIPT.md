# Lagos Fresh Market — demo video script & shot list

**Hackathon:** Open Agentic Web Challenge (Cognizant, Devpost)
**Deadline:** 11 Jan 2027, 17:00 WAT (16:00 UTC)
**Video rule (from the official rules page):** under 2 minutes, must show the
project running in a browser, and **must include the entrant (Peter) explaining
the project — not AI generated**. Must be public on YouTube.

## ⚠️ Peter must record this himself

The silent video in this folder (`lagos-fresh-market-demo-silent.mp4`, 1:42) is
**a draft cut only, not the submission video**. It has no voiceover and no music
on purpose: AI narration is not allowed, and Peter has no personal YouTube
channel yet (creating one needs his own face/ID verification). Peter's job:

1. Record himself on camera (phone is fine) speaking the script below while the
   silent video's footage plays — or re-record the screen himself following the
   shot list, speaking each part as it appears.
2. Keep the whole thing **under 2:00** (this script times to ~1:42).
3. Upload it as **Public** to his own YouTube channel and paste the link into
   the Devpost submission form.
4. Say on camera that prices/stock are **demo data for a fictional stall**
   (Stall 14, Mile 12) — not a real vendor's live prices.

## Spoken script (read this on camera)

**0:00–0:12 — Hero.** "Hi, I'm Peter Maduneme, and this is Lagos Fresh Market —
an open agentic website for a fresh-produce stall at Mile 12 Market in Lagos.
It publishes today's prices and stock in naira, so shoppers — and their AI
agents — can ask about produce before they trek to the market."

**0:12–0:24 — Catalogue.** "There are twelve items, each with a naira price,
today's stock, and dietary notes — vegan, gluten-free, allergens — all published
as public data on the site itself."

**0:24–0:36 — Basket.** "You can fill a basket straight from the catalogue.
The site refuses more than today's stock — and that rule lives in the site's own
code, not in the AI's prompt, so it can't be talked around."

**0:36–0:48 — Checkout.** "Checkout is a demo: pickup is free, delivery is a
flat one thousand five hundred naira anywhere in Lagos. No payment is taken
here — you pay on pickup or delivery, by cash or transfer."

**0:48–1:00 — Confirmation.** "Here is a real demo order: three items for five
thousand three hundred naira, plus the delivery fee — six thousand eight hundred
in total. The order lives only in this tab; refreshing clears it."

**1:00–1:14 — Assistant / BYOK.** "The assistant answers from the same
catalogue, and it can fill the basket and place the order for you — but only
after you confirm anything that can't be undone. It runs on your own AI key:
bring your own key, none is bundled, and I spent nothing building this."

**1:14–1:24 — Network file.** "This is the part that makes it agentic: the
agent network is a public file. Any other agent website can read it and call
this market — no partner site is linked yet, but the door is open."

**1:24–1:34 — Manifest.** "One front agent, four grounded actions, built to the
open agentic web specification, MVP Profile 0.3. The code is open source on
GitHub, Apache 2.0."

**1:34–1:42 — Close.** "Lagos Fresh Market — today's Mile 12 prices, in naira,
for people and for agents. Thank you."

## Shot list (what is on screen at each time)

| Time | Shot (file in `screenshots/`) | What it shows |
|---|---|---|
| 0:00–0:12 | `01-hero.png` | Homepage hero: "Fresh from Mile 12. Priced in naira." |
| 0:12–0:24 | `02-catalogue.png` | Produce list with ₦ prices and stock |
| 0:24–0:36 | `03-basket.png` | Basket after adding tomatoes, plantain, rice — ₦5,300 |
| 0:36–0:48 | `04-checkout.png` | Checkout form, delivery selected, ₦1,500 fee |
| 0:48–1:00 | `05-confirmation.png` | "Demo order received!" — ₦6,800 total |
| 1:00–1:14 | `06-assistant.png` | Assistant section, "API key required" (BYOK, honest state) |
| 1:14–1:24 | `07-network-json.png` | `lagos_fresh_market.network.json` in the browser |
| 1:24–1:34 | `08-manifest.png` | `agent-manifest.json` in the browser |
| 1:34–1:42 | closing card | Title card (built into the video) |

## How the draft footage was made (so the final video stays honest)

- Served from a fresh clone of the public repo on localhost; screenshots taken
  with headless Chrome (Puppeteer + stock Chrome for Testing).
- Basket and order are **real interactions**: real clicks added 1 × Fresh
  Tomatoes (₦1,500) + 1 × Plantain (₦2,000) + 1 × Local Rice (₦1,800) = ₦5,300;
  the real form submit produced order LFM-1796951137438, delivery ₦1,500,
  total ₦6,800.
- No LLM key was used for the footage, so **no agent reply is shown anywhere**:
  shot 6 shows the assistant's real "API key required" state. Peter's final
  recording may show a live assistant answer if he adds his own low-limit key
  on camera — then delete the saved setup afterwards.
- No voiceover, no music, no stock footage, no third-party trademarks.

## Files in this folder

- `lagos-fresh-market-demo-silent.mp4` — 1:42, 1280×800, H.264, no audio.
  Silent captioned draft cut. NOT the submission video.
- `SCRIPT.md` — this file.
- `screenshots/` — the 8 stills above; reuse any of them as Devpost screenshots.
