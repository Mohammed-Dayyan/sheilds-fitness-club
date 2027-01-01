# Shield's Fitness Club demo: handover

## Links (after deploy)
| Path | What |
|---|---|
| `/` | Website. Send this first. |
| `/admin` | Owner app. "Enter as Owner", no password. Built for the phone (bottom tab bar). |
| `/member` | Member app. Phone frame on desktop, full screen on a phone. |

All data is fictional and lives in the visitor's browser. **Reset demo data** is in the admin menu (More → Reset on a phone).

## 5-minute walkthrough
1. **Website on your phone.** Hero → tap a number to show the call works → the red offer band (Christmas & Year-End, ₹9,000) → the price ladder → today's classes with spots left → "When is it quiet?".
2. **The wow moment.** Open `/admin` → Offer Manager → tap **Diwali Offer** → **Save & publish**. Reload the website: banner, hero badge and plan prices all switch. Download the Instagram poster PNG.
3. **Trial form → lead.** Book a free trial on the site. Open Leads in admin: it's there, highlighted. Tap WhatsApp to send the follow-up (phone preview slides in).
4. **Today screen.** Collected today, renewals due, "Send 14 reminders", daily WhatsApp summary preview.
5. **Kids camp.** Register a child on the website → Kids camp in admin → mark half/full paid → "Remind pending".
6. **Classes.** Book a class in `/member/classes` → admin Group class batches shows the roster and spots left.
7. **Member detail.** Freeze a membership for 15 days and show the end date move.

## Real material in the demo (from their public Instagram and Google listing, 31 Dec 2026)
- **Logo**: `/public/brand/logo.png`, cut from the Instagram profile picture (only 150px available). Used in nav, favicon, poster, link preview.
- **Photos** (frames from their reels, ~340px wide, Instagram watermark trimmed): `neon.jpg` (hero + gallery), `floor.jpg` (lat pulldown), `dumbbells.jpg`.
- **Google**: 4.7★ from 367 reviews, and **no website on the listing**. Three real review quotes (first name + initial). Trainer "Nirikshith" is named in a review.
- Pitch use only. Before anything goes live, get the original files and the owner's permission.

## Still needed from the gym
| Slot | What |
|---|---|
| `brand.logo` | Original logo file (PNG/SVG). Current one is upscaled from 150px and soft. |
| `classes` | A Zumba / Bolly Beats class photo |
| `benches` | Benches and racks, wide |
| `coach` | Coach Bharathi BL portrait |
| `kids` | Kids camp group photo |
| Coaches | Photos for Bharathi and Nirikshith; names for the class lead and the yoga/Pilates coach |
| Photos in general | Originals of the reels above (sharper than Instagram frames) |

## Confirm with the owner (marked `CONFIRM` in the config)
- **GST rate.** Set to 5% (gym services moved from 18% to 5% from 22 Sep 2025, per research). Ask their accountant. Also their GSTIN for invoices.
- Which number has WhatsApp (set to the 1st).
- Class rotation by day (current timetable is a sample). Batch size (20).
- Kids camp 2027 dates, ages, timing and fee (sample ₹3,500; website says "fee on call").
- That they're happy for the three Google review quotes and the trainer name to appear on the site.

## Run / build
Needs **Node 22** (Vite 8). `nvm use` reads `.nvmrc`.
```bash
npm install
npm run dev
npm run build   # typecheck + build + pre-render homepage HTML
```

## Deploy to Vercel
```bash
npx vercel --prod
```
`vercel.json` sets the build, routes `/admin` and `/member` to an empty shell, and adds security headers (CSP, HSTS, no framing). After deploy, update `seo.url` / `seo.ogImage` in the config if the domain differs from `sheilds-fitness-club.vercel.app`.

**The demo is `noindex` on purpose** (meta tag, `X-Robots-Tag`, `robots.txt`) so a site for a real business we don't represent yet doesn't appear on Google. That's why Lighthouse SEO shows 66. At go-live remove all three and add a sitemap; everything else in the SEO audit passes.

## Lighthouse (mobile, production build, local)
Performance 87–89 · Accessibility 100 · Best practices 100 · SEO 66 (only the deliberate noindex).

## DEVELOPMENT ONLY, NOT SECURE FOR PRODUCTION
No real auth (a session flag), no real messages or payments, data in localStorage. If the deal closes: OTP login with roles (owner / desk / trainer), a backend with Postgres and row-level security on `gym_id` (every record already carries it), encrypted storage and backups, WhatsApp Business API and Razorpay keys in a secrets manager, consent and data-deletion for member data.

## Next gym
Copy the project, then change `src/config/gym.config.ts`, `src/theme/theme.css` and the sections in `src/site/`. Engine, admin and member app stay as they are.
