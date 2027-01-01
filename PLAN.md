# Shield's Fitness Club, Basavanagudi: pitch demo plan

Engine from Hyper X (`../hyperx-fitness-demo/web`). New skin, new homepage, config-driven.

## Stack (same as Hyper X)
Vite 8 + React 19 + TypeScript + Tailwind v4 + Zustand (persisted to localStorage) + React Router 7 + Recharts + Lucide. Static, no backend. App lives at the project root (Hyper X used `web/`), so Vercel needs no root-directory setting.

## Reuse as-is (copied, renamed tokens only)
- `lib/date.ts`, `lib/format.ts` (₹ formatting, BMI with Asian-Indian cut-offs, masking, templating)
- `lib/selectors.ts` (member status, in-gym-now, busy-by-hour, crowd level, revenue, streak, equipment status)
- Seed engine: deterministic PRNG, members/payments/check-ins/leads/equipment/messages generation
- Store actions: messages + phone preview, leads → convert, renew, check-in, automations toggle, equipment issues, staff attendance, PT sessions, workout + weight log, reset demo, cross-tab sync
- UI kit (`Button`, `Tag`, `Field`, `Input`, `Select`, `Segmented`, `Switch`, `Panel`, `Avatar`), toasts, WhatsApp phone preview, entry-pass QR
- Admin screens: Renewals, Leads, Members, Member detail, Check-ins, Staff, Equipment, Automations (Messages), Instagram poster generator
- Member app: Workout log, Progress chart, entry pass

## Change
- **Everything gym-specific moves into `src/config/gym.config.ts`** (name, phones, address, timings per day, plans, GST, offer presets, classes + batches, coaches, facilities, kids camp, social proof, SEO, copy). Seed, store, templates, site and SEO read from it. No "HyperX" string left in code.
- **One theme file `src/theme/theme.css`**: colours, fonts, radii, motif. Components use semantic tokens (`base`, `panel`, `raised`, `line`, `ink`, `mute`, `crest`, `steel`, `go`, `warn`), so a new gym is a token swap. Charts/canvas read the same CSS variables.
- `index.html` title/meta/Open Graph/JSON-LD generated at build time from the config (Vite plugin). Homepage HTML pre-rendered at build so Google sees the content without running JS.
- Offers: from "one yearly price + slots" to **seasonal offers with start/end dates, per-plan prices, bonus months and perks**. The active one is whichever is switched on and in date.
- Admin layout: **mobile-first** (bottom tab bar + "More" sheet, list rows instead of tables). No "best on desktop" banner.
- Member app moves to `/member`; drops Diet and Steam (Shield's has neither on record), adds class booking.
- Dropped: Google review booster, steam slots (not in Shield's brief).

## New
- Website, written from scratch for Shield's (12 sections in the brief).
- **Offer Manager** with Diwali / Summer / Christmas / Anniversary presets from their real posters; the live offer drives the website banner, hero badge and plan prices.
- **Group class batches**: Zumba, Aerobics, Bolly Beats, Power Yoga, Pilates, Strength & Conditioning; morning 7–8 AM and evening 7–8 PM; capacity, bookings and per-batch attendance.
- **Kids Summer Camp**: website enquiry form → registrations in admin (parent, child, age, fee status, mark paid).
- **Payments** screen: UPI / cash / card split, GST invoice view (CGST + SGST 9% each), plan revenue.
- Freeze / extend membership.

## Design: "Armoury / Crest" (not Hyper X)
| | Hyper X | Shield's |
|---|---|---|
| Display type | Barlow Condensed 800 italic | **Anton** (upright, poster-heavy) |
| Body | Barlow | **Archivo** (variable, condensed width for numbers) |
| Colour | Blue + red on blue-black | **Crest red on warm black**, cool steel for data, bone-white text |
| Motif | −6° slash | **Shield point / chevron** cuts, crest frame, rivet hairlines |
| Corners | 4–10px | 2px, squarer, plate-like |
| Pricing | Daily-cost cards | **Price ladder**: 4 steps, annual is the tallest |
| Glow | Logo X | Only the neon sign moment in the hero |

## Safety
DEVELOPMENT ONLY, NOT SECURE FOR PRODUCTION. Demo gate, not auth. Fictional members. No messages sent. Every record keeps `gymId` for tenant isolation later. Demo site is `noindex` until the gym approves it.
