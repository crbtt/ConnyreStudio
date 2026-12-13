> **Replaced.** The R5 build in `site/` has replaced this Round 4 draft; `site/README.md` is the current reference.

# Connyre Studio — Style Guide

> **Status: DRAFT 0.1 (Dec 2026).** Synthesized from design Rounds 1–4. Not final. Fonts, palette and components are proposed, pending a Round 5 build of the synthesis.

## 1. The idea

**Desert cocktail hour, not a saloon.** A collector's site for original paintings, fiber and editions by Connyre (pronounced "Connor"). The paintings are loud, funny and colorful; the site is warm, quiet and documented so they can be.

The synthesis of Round 4:

| Job | Source concept | What we keep |
|---|---|---|
| Site frame / mood | 4j Porch Light | Time-of-day palettes (Noon, Cocktail hour, Porch light) |
| Browsing | 4b Cocktail Hour | Warm salon hang, with a "take it down" detail panel |
| Inquiry / commerce | 4i Red Dot | Dot mechanic: available, on hold, sold |
| Artwork pages | 4a Edition Sheet | Each work shown as a documented sheet: whole, uncropped, numbered, marked |

## 2. Principles

1. **Regional through materials and light, never motifs.** No cacti, coyotes, arches-as-decoration, turquoise-and-silver, or Western wood type.
2. **Document like a print workshop.** A number, a mark and a provenance signal value. No sales language.
3. **Collected, not decorated.** One signature gesture per page. Everything else stays quiet.
4. **Commerce shares the room.** "Inquire" sits beside the work. It never becomes a funnel.
5. **Humor lives in words and interactions,** not ornament. The paintings supply the color.

## 3. Never

- Crop a painting in a listing or hero. Use `object-fit: contain` on a paper mat.
- Put text over artwork.
- Use color blocks that compete with the work (the Round 3c lesson).
- Use tape, pins, index cards or other scrapbook props (the Round 3d lesson).
- Default to a generic black "night portfolio" (the Round 3b lesson). Night exists only as the Porch light palette.
- Use urgency copy ("Only 2 left!", countdowns, pop-ups).

## 4. Color

Three time-of-day palettes share one token set. See `tokens.json`. The default is chosen by the visitor's local time and can be switched by hand (the choice persists).

| Token | Noon | Cocktail hour | Porch light |
|---|---|---|---|
| `bg` | #F1E9DA | #E3AE93 | #25303B |
| `sub` | #E6D8BF | #D69A7E | #1E2731 |
| `ink` | #3A3029 | #3A2219 | #F0E5D0 |
| `soft` | #6E6155 | #5E3A2C | #B8B0A2 |
| `accent` | #4F8580 | #2F5E64 | #F2C46B |
| `line` | ink @ 25% | ink @ 30% | ink @ 22% |
| wordmark | ink | ink | bone |

Fixed across palettes:

- **Paper** `#F8F4EC`: the mat behind every artwork. Never tinted by the palette.
- **Red dot** `#C23B22`: availability/sold marker and the Good Company sign-up. Use for nothing else.
- **Colophon** `#1F1C19` with bone `#EEE8DC` text for the footer.

Rules: text meets 4.5:1 on its ground. `soft` is for captions and metadata only. The accent is for links and one primary action per view.

## 5. Type

Proposed (from 4j + 4a). Alternates are listed if the pairing fails a Round 5 review.

| Role | Face | Notes |
|---|---|---|
| Display + body | **Petrona** (300/400/600, italics) | Italics carry the voice: headlines with one italic word, pull quotes |
| UI + labels | **Commissioner** 400/500 | Nav, buttons, form labels |
| Documentation | **IBM Plex Mono** 400/500 | Sheet numbers, medium/size, drawer labels. Uppercase, +0.06em tracking, 11px |

Alternates: Bodoni Moda (4a, more formal), Rufina + Jost (4b, warmer).

Scale (desktop / mobile, px): Display 68/44 · H2 56/34 · Pull quote 46/30 · Lead 21/18 · Body 19/17 · Caption 15/14 · Mono label 11/11.

Line-height: display 0.98–1.05, body 1.55–1.6. Letter-spacing: display −0.02em. Use `text-wrap: pretty` on all running text and `balance` on headings.

## 6. Layout

- Desktop design width 1440; content gutter 56px. Mobile 390; gutter 20px.
- Section rhythm: 96–120px vertical on desktop, 48px on mobile.
- Grids use `minmax(0,1fr)` tracks and wrap. No fixed heights on text boxes.
- Hairlines: 1px `line`. Shadows only on paper (see Components), never on UI.

## 7. The artwork sheet (signature object)

Every artwork appears on a paper sheet:

- Paper `#F8F4EC`, padding about 12% of the image width, a bit less at the bottom.
- Caption row inside the sheet: `No. 06` (italic) · plate/title · `Connyre` (italic).
- The artist's chop: a small red square with an italic "C", overlapping the right edge.
- Shadow: `0 1px 1px rgba(31,28,25,.12), 0 40px 50px -36px rgba(31,28,25,.5)`.
- Crop marks (corner hairlines) only on the artwork page hero.

## 8. Imagery

- Artwork files: flat, color-corrected scans with no frame and no wall mockup in listings. Wall/room shots (`room-bar`, `room-raven`) go only on artwork pages, as a second view.
- Weave textures (`weave-*`) are for fiber works and their drawer only.
- `grain.png` may sit at 4–6% opacity on `bg`, never on paper.
- Studio portrait: TBD. Placeholder until supplied.

## 9. Motion

Slow and physical, like a drawer sliding or a light coming on. Use 240–400ms with `cubic-bezier(.2,.7,.2,1)`. Palette changes crossfade over 600ms. Respect `prefers-reduced-motion`: no parallax and instant palette swaps. Scrolling patterns are in `Scrollers.md`.

## 10. Related docs

- `Voice.md`: copy rules and approved lines
- `Components.md`: component inventory and states
- `Scrollers.md`: scroll patterns and libraries for the artwork
- `tokens.json`: machine-readable tokens
- `Open-Questions.md`: decisions still open
