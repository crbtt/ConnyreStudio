> **Replaced.** The R5 build in `site/` has replaced this Round 4 draft; `site/README.md` is the current reference.

# Components — DRAFT

Reference implementations live in the Round 4 design files (`R4a`, `R4b`, `R4i`, `R4j`). The names below are proposals.

## Site frame
- **Header**: mono tagline (left) · wordmark (center) · nav (right). The wordmark swaps ink/bone per palette. Mobile: wordmark + "FLAT FILE ☰".
- **Hour switch** (4j): three-way segmented control: Noon / Cocktail hour / Porch light. Defaults to local time and persists in `localStorage`. Lives in the header or footer, never in the hero.
- **Colophon footer**: dark `#1F1C19`, Good Company sign-up, contact, a "Set in …" credit and ©.

## Artwork
- **Sheet** (4a): see Style.md §7. Sizes: hero (520px image), card (in grid), thumb (rail).
- **Red dot** (4i): 10–12px circle beside the sheet number.
  - none = available · half (outlined) = on hold · filled red = sold.
  - Hover/focus label in mono: "AVAILABLE", "ON HOLD", "SOLD, IN A GOOD HOME".
- **Inquire link**: mono 10–11px, accent color, trailing →. Opens a prefilled email or a short form with the work number attached.
- **Take-it-down panel** (4b): clicking a work in the salon wall opens it at full size in a side/over panel with documentation and Inquire. Esc closes it; it is focus-trapped and deep-linkable (`/work/06`).

## Browsing
- **Salon wall** (4b): mixed-size hang on a warm wall. Desktop only; mobile falls back to a two-column sheet grid.
- **Flat file drawers** (4a): accordion; one drawer open at a time; the open drawer shows a 6-up (desktop) / 2-up (mobile) sheet grid. Each drawer label is a mono tag in a hairline box.

## Forms
- **Email field**: underline only (1px), mono placeholder, red-dot-colored submit.
- Inline success: "You’re in. Watch the mailbox."

## States to design in Round 5
Loading (paper sheet with no image, no spinners), empty drawer, sold-out edition, form error, Porch light versions of every component.
