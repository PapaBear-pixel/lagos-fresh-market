# Submission checklist — Open Agentic Web Challenge

Hackathon: Open Agentic Web Challenge (Cognizant) — Devpost:
https://cognizant-agenticweb.devpost.com/ — deadline **11 Jan 2027, 17:00 WAT**
(16:00 UTC). Judging 11–18 Jan 2027. Nigeria is eligible. Entry is free.

## Done (verified)

- [x] Working open agentic website, new for this hackathon, built with standard
      web tech (HTML/CSS/JS/JSON), no server, no paid service.
- [x] Public conforming `.json` file describing the agent network:
      `agent-manifest.json` + `lagos_fresh_market.network.json` (built from
      `lagos_fresh_market.hocon` with the official `build_network.mjs`; `--check` clean).
- [x] Runtime file that runs the network in the browser: `runtime/` (skill's
      runtime, copied unchanged).
- [x] Interface to interact with the network: the assistant chat on `index.html`
      with BYOK model settings (visitor's key, hosted Otari default).
- [x] Network callable by other agent sites: `bridge/` + `bridge/bridge-actions.js`
      shares the public catalogue read (`callerOrigins: ["*"]`); `check_partner.mjs`
      reports "OK: can be called from other sites".
- [x] 10/10 Node tests pass (`node --test "tests/*.test.mjs"`); served locally and
      all public files return 200 with `Access-Control-Allow-Origin: *`.
- [x] One front agent (`market_assistant`), 4 grounded actions, confirmation dialog
      for the irreversible demo order, stock + delivery-fee rules enforced in the
      site's own code, not in the prompt.

## Still needs Peter (do not submit without these)

- [ ] **Register on Devpost** (free account) and click "Join Hackathon" on
      https://cognizant-agenticweb.devpost.com/ — the project is already registered
      there per the hackathon list (11 Dec 2026); confirm the registration.
- [ ] **Deploy the site publicly** (free: GitHub Pages / Netlify / Cloudflare Pages)
      and keep it live until at least 18 Jan 2027, 17:00 WAT (one week after judging
      ends). Use `_headers` for the CORS/CSP rules. Replace `<your-host>` in the
      README with the real URL; the network URL is `<host>/lagos_fresh_market`.
- [ ] **Demo video (< 2 minutes, YouTube, public):** Peter on camera explaining the
      project, with footage of the site running in a browser (AI narration is not
      allowed; judges are not required to watch past 2:00). **Draft ready:**
      silent captioned cut (1:42) + finished script + shot list in `video/`
      (`video/SCRIPT.md`) — Peter records his own on-camera/voiceover version
      over it and uploads to his own YouTube channel (no personal channel exists
      yet; creating one needs his own face/ID verification). Suggested script:
      0:00 the problem (Mile 12 prices/stock in naira), 0:30 ask the assistant +
      basket, 1:00 place a demo delivery order + confirmation dialog, 1:30 the
      public network files and how another site can call it.
- [ ] **Screenshots** of the site (at least one) for the Devpost form — 8 ready
      in `video/screenshots/` (hero, catalogue, basket, checkout, confirmation,
      assistant, network JSON, manifest).
- [ ] **Text description** for the Devpost form (draft in README.md "What the
      assistant can do" — adapt it, ~1 paragraph + feature list).
- [x] **Push the code to a public GitHub repo** — DONE 11 Dec 2026:
      https://github.com/PapaBear-pixel/lagos-fresh-market (public, main,
      commit 4613d98, Apache-2.0). Fresh-clone verified: 10/10 tests pass, all
      public files return 200.
- [x] **Video draft** — DONE 11 Dec 2026: silent captioned draft cut
      (`video/lagos-fresh-market-demo-silent.mp4`, 1:42, 1280×800, no audio) from
      the real running site, plus finished script + shot list (`video/SCRIPT.md`)
      and 8 screenshots (`video/screenshots/`). **NOT submittable as-is: Peter
      must record his own on-camera/voiceover version (AI narration banned)
      and upload it to his own YouTube channel.**
- [ ] **Live check with a real key:** open the deployed site, add your own LLM key
      in ⚙ AI model settings, try each sample query in `agent-manifest.json`
      (especially the order flow and the "cannot do" question), then delete the saved
      setup and close the tab. Use a low-limit key.
- [ ] Optional, encouraged by the rules: list the site in the repo's
      `docs/agentic_websites.md` (pull request) and/or the NANDA Index, so other
      agent sites can find and call it.

## Gaps / flags

- No partner site is linked yet (the market network calls no other network). This
  is allowed — the rules say "optionally with other agentic websites" — and the
  site is itself callable by others. A Lagos delivery partner network is the
  natural follow-up if time allows before the deadline.
- No publisher-funded inference: visitors use their own key (BYOK), as the
  challenge intends. No key is bundled and no money was spent.
- Prices/stock are demo data for a fictional stall (Stall 14, Mile 12), not a real
  vendor's live prices. Say so in the video and description.
