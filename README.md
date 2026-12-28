# 2027 Stranger Pact | ميثاق ٢٠٢٧

**Live demo:** https://pact-2027.lamaz2002.workers.dev

<!-- Add a screen recording here: ![demo](docs/demo.gif) -->

Write one goal for 2027. A red thread ties it to a stranger's goal, and the experience ends in a sky full of lanterns, one for every pact. No accounts, Arabic and English.

صفحة هبوط تفاعلية: تكتبين هدفاً واحداً لـ٢٠٢٧، فيربطه خيط أحمر بهدف غريب، وتنتهي التجربة بسماء من الفوانيس. بدون حسابات، عربي وإنجليزي. أضف `?locale=en` أو `?locale=ar` للرابط لتغيير اللغة.

## Why this project

A small UX experiment in **social curiosity**: can a single action, with no sign-up, create a warm moment with a stranger that people want to share? The design is built around one action and one emotion.

| Decision | Why |
|---|---|
| One input, one button | Lowest possible friction, no login |
| Free text (60 chars) over a preset list | Personality is what makes the card worth sharing |
| Instant match with the latest stored goal | Waiting kills curiosity; the page never feels empty |
| Seed goals are labelled "opening goal from the site" | Never pretend a seeded goal is a real stranger |
| Country + flag only, no city | Feels real and far away, with minimal privacy cost |
| Red thread, knot, then lanterns | Gives a moment people screen-record and share |
| Downloadable pact card (PNG) + link share | The share loop: share, friend writes a goal, friend shares |

## Safety and privacy

- No raw IP is stored. Only a salted daily hash (rate limiting and not showing you your own goal).
- Limits: 5 pacts and 20 reports per visitor per day.
- Moderation: Arabic and English banned-words list with normalization, link and phone detection, and self-harm phrases that are never published (a gentle message is shown instead).
- A goal is hidden after reports from 2 different visitors.
- All output rendered with `textContent` (no HTML injection), origin check on the API, CSP headers.
- Goals are deleted after 30 days by a cron trigger.
- Known limit: spaced-out letters (like "f u c k") can slip past the word list. The report button is the second safety net.

## Stack

Cloudflare Workers (API) + Cloudflare D1 (SQLite) + vanilla HTML/CSS/JS. No frontend libraries. Thread, knot and lanterns are SVG and CSS. The share card is drawn on a canvas in the browser, so no image storage is needed.

```
public/            UI: index.html, style.css, app.js, og.png, favicon.svg
src/worker.js      API: /api/pact  /api/report  /api/stats
src/moderation.js  Filtering (word lists live here)
src/seeds.js       20 opening goals for the empty start
schema.sql         D1 tables
wrangler.jsonc     Config (D1 binding)
```

## Run it yourself

```bash
npm install
npx wrangler login
npx wrangler d1 create pact-2027     # paste database_id into wrangler.jsonc
npm run db:remote                    # create tables
npx wrangler secret put SALT         # optional: random salt for the daily hash
npm run deploy
```

Local development:

```bash
npm run db:local
npm run dev        # http://127.0.0.1:8787  (country shows as US locally)
npm test           # moderation tests
```

## Things to know

- Flags load from `flagcdn.com` and the Cairo font from Google Fonts. If they fail, the country code and a system font are shown instead.
- Image sharing uses the Web Share API on mobile. On desktop, use the download button; sharing copies the link.
- D1's free tier is plenty for a project this size.

## Next ideas

- Real-time matching with a short wait for a live stranger
- Smarter moderation (AI check) if traffic grows
- A "Mind Meld" mode: type the first word that comes to mind, match with a stranger
