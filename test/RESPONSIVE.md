# Responsive coverage

The site is a single page with three designs (terminal, blueprint, editorial) plus a standalone `404.html`. The browser scope of the test runner checks all four at every viewport below. The source of truth is the `VIEWPORTS` array in [`lib/suites/e2e.mjs`](./lib/suites/e2e.mjs); this file explains why those sizes are there.

## Matrix

| Group | Viewports | Why |
| :--- | :--- | :--- |
| Phone, portrait | 320×568, 360×640, 360×800, 375×667, 390×844, 393×852, 412×915, 414×896, 430×932 | Small iPhone/Android through current Pro Max and Pixel sizes |
| Phone, landscape | 568×320, 667×375, 844×390, 852×393, 896×414, 932×430 | Short-height rules (`max-height: 560px`) and rotated controls |
| Tablet | 600×960, 768×1024, 820×1180, 1024×768, 1180×820, 1366×1024 | iPad, iPad Air and iPad Pro in both orientations |
| Desktop | 1280×720, 1366×768, 1440×900, 1536×864, 1600×900, 1920×1080, 2560×1440, 3440×1440, 3840×2160 | HD laptop through ultrawide and 4K |
| Breakpoint edges | 280, 419/420/421, 479/480/481, 599/600/601, 619/620/621, 719/720/721, 759/760/761, 819/820/821, 899/900/901 px (all ×900) | Just below, at and just above every `@media` threshold (420, 480, 600, 620, 720, 760, 820, 900) so an off-by-one rule cannot slip through |

That is **55 viewports × 4 views = 220 geometry checks**, plus the mobile interaction checks below. Height is part of the matrix: a 390×844 phone and an 844×390 rotated phone hit different CSS.

## What is asserted

1. **Geometry, at every viewport:** `document.documentElement.scrollWidth - window.innerWidth <= 1` and the active panel is taller than 60px. No horizontal page overflow, no empty view. At 320px and 390px every element inside the active panel is audited too: nothing hides overflow (`scrollWidth` above `clientWidth` while `overflow-x` is `visible`/`hidden`) and nothing ends past the panel's right edge, so content is not clipped even when the page itself does not scroll.
2. **Touch targets, at 320px and 390px:** every visible standalone button or link is at least 24×24 CSS px (WCAG 2.2 SC 2.5.8). This caught editorial's `.ed-brand` (23.8px), its footer licence link (14px) and the 404 command links (22px); all three now have `min-height: 24px`; the 404 command links also have `min-width: 24px` so the short `[X]` label is tappable. The terminal font-credits link also carries a 24px target (`display: inline-block` + `min-height: 24px`), and editorial's in-sentence prose links get a 24px line (`padding: 4px 1px; line-height: 24px`).
3. **Tab rail, at 320px and 390px:** the three tabs share the width equally (`grid` with `repeat(3, minmax(0, 1fr))`), the rail never scrolls sideways (`overflow-x` stays `visible`, `scrollWidth` equals `clientWidth`), every tab sits fully inside the rail, and the three widths differ by at most 2px. Labels stack under their icons instead of being clipped; the active tab is always fully visible.
4. **Nothing is pinned:** the rail is `position: relative` (normal flow, the containing block for its absolute labels) and the design toolbars (`.bar`, `.ed-topbar`) are `static`. After scrolling 1200px the rail and the toolbar have both left the viewport and nothing covers the content.
5. **No rule in the top chrome:** the rail, the blueprint toolbar and the editorial topbar have no `border-bottom`; blueprint and editorial tabs have no top/bottom border and the selected tab has no offset shadow; the blueprint frame drops its 2px border below 720px. The only horizontal lines left near the tabs belong to the content (blueprint section rules, editorial hairlines).

### Deliberate exceptions

- Links **inside a sentence** (for example the profile links in the manifesto) are exempt from SC 2.5.8 and are not measured as standalone targets; the editorial design still gives them a 24px line height (`.prose a`) for a comfortable tap box.
- The visually hidden `.skip-link` is measured when focused; its resting 1px box is not a target.
- `.sr-only` headings have a 1px box and a large `scrollWidth` by design; they are not visible content.

## Visual baselines

`test/baselines/` holds six viewport screenshots — each design at 320×844 and 390×844. The browser scope re-captures them, decodes both PNGs in a blank page and compares them pixel by pixel. A shot fails when its size differs or when more than **2%** of pixels change by more than 16/255 on any channel. This catches clipping, overlap and unexpected restyling that geometry checks cannot see.

Two things keep the pixels repeatable: the page clock is frozen at 2026-06-15 10:30 (the terminal header prints the time and the log tokens come from the month) and the run emulates `prefers-reduced-motion: reduce` (no reveal or caret animation).

Regenerate after an intentional visual change, then commit the PNGs:

```bash
UPDATE_BASELINES=1 node test/run.mjs --only e2e
```

The baselines are rendered by the Chrome on this machine. A different OS or a font-stack change can push the ratio up; regenerate rather than loosening the limit.

## Run it

```bash
node test/run.mjs --only e2e            # the matrix, about a minute in real Chrome
node test/run.mjs --only e2e --verbose  # print every viewport and every check
test/regression.sh                      # the release gate, --strict
```

If Playwright or Chrome is unavailable, the `e2e` scope reports **SKIP** with the reason; `--strict` (used by `regression.sh`) turns that into a failure.

## Adding a viewport

Add `[label, width, height]` to the right group in `VIEWPORTS` in [`e2e.mjs`](./lib/suites/e2e.mjs). Keep this table in sync. For a new `@media` threshold, add its −1 / exact / +1 edges to `BREAKPOINTS`. If the new size exposes a fix, add the fix to both places when a rule is duplicated: the external file in `css/` and its inline copy in `index.html`.
