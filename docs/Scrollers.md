> **Replaced.** The R5 build in `site/` has replaced this Round 4 draft; `site/README.md` is the current reference.

# Scrollers for the artwork — DRAFT NOTES

The goal is to show many loud, square-ish paintings **whole and uncropped** without the site feeling like a carousel store. Pick a pattern per job, not one everywhere.

## Recommended patterns, ranked for this artist

1. **Snap rail of sheets (horizontal)**: best for "Recently finished" and drawer previews.
   - Native CSS: `overflow-x: auto; scroll-snap-type: x mandatory;` and each sheet uses `scroll-snap-align: center`.
   - Each sheet keeps its paper mat and number, so it reads as a flat file being flipped, not a slider.
   - Show a partial next sheet (about 15%) as the affordance. No dots and no autoplay.
   - Add arrow buttons for mouse users and keyboard arrows when the rail is focused.

2. **Pinned sheet, scrolling documentation**: best for artwork pages.
   - Sheet is `position: sticky` on the left; title, medium, size, story and room views scroll on the right.
   - Pure CSS; no library. Collapses to stacked layout on mobile.

3. **Salon wall pan (4b)**: best for the homepage browsing moment, desktop only.
   - A wide wall that pans horizontally as you scroll vertically, or by drag.
   - Needs a scroll-linked transform: GSAP ScrollTrigger `pin` + `scrub`, or CSS `animation-timeline: view()` where supported.
   - Must offer "Take it down" on click and a plain grid fallback (mobile, reduced motion).

4. **Time-of-day scroll (4j, optional)**: palette shifts from Noon → Cocktail hour → Porch light as you scroll the homepage.
   - Hard to do well and it overrides the visitor's hour. Prototype it before committing, keep the manual switch, and disable it under reduced motion.

5. **Full-screen swipe viewer**: only inside the take-it-down panel, for flipping between works on mobile. Swipe plus pinch-zoom to see brushwork.

**Avoid:** autoplay carousels, infinite scroll in the Flat File (collectors want to know how much there is), scroll-jacked smooth scrolling on mobile, and parallax on artwork (it reads as cropping).

## Tools

| Need | Pick | Why |
|---|---|---|
| Rails, snap | **Native CSS scroll-snap** | No JS, accessible, performs well. Default choice |
| Rail with drag, arrows, a11y polish | **Embla Carousel** | Small, headless, so it inherits our styling. Better fit than Swiper for an un-carousel look |
| Scroll-linked pan / pin (salon wall) | **GSAP + ScrollTrigger** | Most reliable pin/scrub; now free to use, including plugins |
| Simple scroll-linked reveals | **CSS scroll-driven animations** (`animation-timeline: scroll()/view()`) | Zero JS. Supported in Chromium and recent Safari; Firefox needs a fallback, so treat it as progressive enhancement |
| Smooth-scroll feel (desktop only) | **Lenis** | Lightweight, works with ScrollTrigger. Optional; turn it off on touch devices and under reduced motion |
| Zoom viewer | **PhotoSwipe** | Proven pinch/zoom lightbox, deep-linkable |

## Implementation notes
- Reserve image aspect ratios (`aspect-ratio`) so rails don't jump while loading.
- Use `loading="lazy"` beyond the first viewport and serve AVIF/WebP with `srcset`. Paintings need 2× for brushwork on artwork pages only.
- Use `overscroll-behavior-x: contain` on rails so trackpads don't trigger browser back.
- Every scroller must be operable by keyboard and labeled (`role="region"`, `aria-label="Recently finished"`).
- Verify support for the chosen tools before building; check versions and licenses at the time of implementation.
