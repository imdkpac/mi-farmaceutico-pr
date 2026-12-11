---
trigger: always_on
description: Mi Farmacéutico en PR brand, design and de-slopping rules. Applies to every UI, styling and copy task.
---

# Mi Farmacéutico en PR: brand and design rules

Site: Vite + React 18 + Tailwind, Spanish by default. Audience: families caring for elderly parents in Puerto Rico, many of them older adults or adult children abroad. Mood: warm, calm, trustworthy, Puerto Rican, clinical but human. The owner (Christian, Pharm.D.) approves every change. Open a PR, never merge. If a rule here conflicts with a task, follow the task's exact words and tell the owner about the conflict. Do not change code, copy or design that the task did not ask about.

## Palette A (only these)
- Pine `#0F2E30` text and dark surfaces. Deep pine `#1A4A4D` (use this value everywhere; `index.css` still has `#1E4C4D`, fix it only when a task asks).
- Paper `#F4EFE6` page ground. Sand `#E2D6BF` cards and rules. Sage `#A8BDA6`, muted ink `#51615D`.
- Flamboyán `#E2512F` is the one accent, once per major section. `#B5381A` for accent text on light ground and closed or alert states.
- Use the existing tokens in `tailwind.config.js` and `src/index.css`. Never pure black. No gradients, no purple, no new colors.
- Cards separate by fill, not outlines. 28px container radius. Pill capsule buttons. Pine is the dominant brand color, not cream.

## Fonts and type
- Headings: Fraunces, weight 500. Body and UI: DM Sans. No third font, no Inter, no monospace (use `tabular-nums` for numbers).
- Type scale: 16 / 18 / 20 / 24 / 30 / 36 / 48 / 60 px only. Body 18px or larger on content pages. 16px only for captions and sources. Never smaller than 16px.
- Plan-card titles stay large (30px). Prices larger than titles.
- Add `text-balance` to h1 and h2. Large headings: tight leading (about 1.05 to 1.1 at 48 to 60px), letter spacing no tighter than -0.02em, only at 36px and up. Headings upright, never italic.
- Reading text under 80 characters per line. One left and right edge per page.

## Icons, badges, controls
- Phosphor only (`@phosphor-icons/react`), one weight per page (regular unless the task says duotone). Never Lucide. Do not add Lucide icons; replace them only when a task asks.
- A visible text label beside every icon. Icon-only buttons keep an `aria-label`. Decorative icons get `aria-hidden="true"`. Use icons sparingly, at most one per card title, heading or row.
- No icons inside colored tiles or circles.
- Badges: only "Más elegido" exists. Do not add pills, chips, eyebrows or tracked all-caps labels. Do not add "Precio fundador", "Pago único" or "Mismo día" pills.
- Tap targets at least 44px. Visible keyboard focus.
- Home hero: the clickable 3D logo is the only Builder entry, with a low-word "Toque aquí" cue. Do not add buttons to the hero.

## De-slop rules
- Prefer a visual that says it with less reading (a sourced chart, the PR map, a step path, a badge) over a paragraph. Every chart shows title, units and source.
- Avoid: gradient headline text, accenting one word of a headline, identical three-card rows as filler, numbered 01/02/03 unless the content is a real sequence, ` · ` meta strings, ` → ` on every link, glowing or floating elements, fake window mockups, default grey card shadows, faint grid backgrounds, captions that explain a picture, filler charts.
- No invented testimonials, numbers or stats. Every statistic cites a source.
- Motion: only to draw attention or to answer an action (open, expand, confirm). No fade-in-on-scroll sections, parallax, scroll-jacking, tilt, carousels or timed tabs. Content must show without JavaScript or animation. Always honor `prefers-reduced-motion`. A linked card may lift 2px and a button may press; nothing more unless asked.
- One button pair, one card style, one radius scale, one link look. Boxes at most two deep.

## Images, video, audio
- Do not add photos, stock or AI images, illustrations or image placeholders. The owner makes images with Nano Banana and sends finished files. When placing them: AVIF first with WebP fallback, name `mf-[page]-[place]-[variant].[ext]`, Spanish alt text, `loading="lazy"` below the first screen. Video loops are muted, `playsinline`, `loop`, `preload="metadata"`, with a poster; show the poster under reduced motion. Audio never autoplays.
- Never present an AI image as a real patient, pharmacist, client or testimonial. The owner's portrait is only his real photo (`public/christian-portalatin.jpg`). Do not draw or regenerate the logo; use `public/logo.png`.

## Content rules (never break)
- No readmission-reduction claims. No legal advice.
- Never write "healthcare proxy". Never write "HIPAA safe". Privacy wording is the owner's and Natalie Ramos's to approve.
- The $165 price is never shown on public pages or checkout. Business hours appear only where people book, call or message; never add hours elsewhere.
- Do not show the pharmacist license number anywhere unless the owner asks.
- Phone (787) 667-6560. Public email portalatin@mifarmaceuticopr.com.
- Services order: smallest commitment first (free 15-minute conversation, $70 consult, $350 home visit, monthly plans, hospital transitions, then hospital and senior-home programs). Prices large, each plan lists only what it includes, money-back policy stated once.
- Do not touch `public/builder.html`, `/acuerdo-de-servicio`, prices, refund text or privacy wording unless the task names them.

## Before you finish
- Run `npm run build`. Check at 1440, 768 and 390 px: zero console errors, no horizontal scroll, no icon separated from its label, tap targets 44px or more.
- Reply in text with a file:line list of what changed and anything that conflicted with these rules. Do not attach or send screenshots unless the owner asks.
- Open a PR and stop. Never merge.
