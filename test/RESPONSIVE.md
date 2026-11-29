# Responsive coverage

The site is a single page with three designs (terminal, blueprint, editorial) plus a standalone `404.html`. The browser scope of the test runner checks all four at every viewport below. The source of truth is the `VIEWPORTS` array in [`lib/suites/e2e.mjs`](./lib/suites/e2e.mjs); this file explains why those sizes are there.

## Matrix

| Group | Viewports | Why |
| :--- | :--- | :--- |
| Phone, portrait | 320×568, 360×640, 360×800, 375×667, 390×844, 393×852, 412×915, 414×896, 430×932 | Small iPhone/Android through current Pro Max and Pixel sizes |
| Phone, landscape | 568×320, 667×375, 844×390, 852×393, 896×414, 932×430 | Short-height rules (`max-height: 560px`) and rotated controls |
| Tablet | 600×960, 768×1024, 820×1180, 1024×768, 1180×820, 1366×1024 | iPad, iPad Air and iPad Pro in both orientations |
| Desktop | 1280×720, 1366×768, 1440×900, 1536×864, 1600×900, 1920×1080, 2560×1440, 3440×1440, 3840×2160 | HD laptop through ultrawide and 4K |
| Breakpoint edges | 280, 399/400/401, 419/420/421, 479/480/481, 599/600/601, 619/620/621, 759/760/761, 819/820/821, 899/900/901 px (all ×900) | Just below, at and just above every `@media` threshold (400, 420, 480, 600, 620, 760, 820, 900) so an off-by-one rule cannot slip through |

That is **50 viewports × 4 views = 200 geometry checks**, plus the mobile interaction checks below. Height is part of the matrix: a 390×844 phone and an 844×390 rotated phone hit different CSS.

## What is asserted

1. **Geometry, at every viewport:** `document.documentElement.scrollWidth - window.innerWidth <= 1` and the active panel is taller than 60px. No horizontal page overflow, no empty view.
2. **Touch targets, at 320px and 390px:** every visible standalone button or link is at least 24×24 CSS px (WCAG 2.2 SC 2.5.8). This caught editorial's `.ed-brand` (23.8px), its footer licence link (14px) and the 404 command links (22px); all three now have `min-height: 24px`; the 404 command links also have `min-width: 24px` so the short `[X]` label is tappable.
3. **Tab rail, at 320px and 390px:** the three tabs share the width equally (`grid` with `repeat(3, minmax(0, 1fr))`), the rail never scrolls sideways (`overflow-x` stays `visible`, `scrollWidth` equals `clientWidth`), every tab sits fully inside the rail, and the three widths differ by at most 2px. Labels stack under their icons instead of being clipped; the active tab is always fully visible.

### Deliberate exceptions

- Links **inside a sentence** (for example the profile links in the manifesto) are exempt from SC 2.5.8 and are not measured as standalone targets.
- The visually hidden `.skip-link` is measured when focused; its resting 1px box is not a target.
- `.sr-only` headings have a 1px box and a large `scrollWidth` by design; they are not visible content.
- Below 600px the terminal container uses a negative margin to cancel the body padding and run edge to edge. Its panel therefore reports a `scrollWidth` slightly larger than its own client width; the page itself does not overflow.

## Run it

```bash
node test/run.mjs --only e2e            # the matrix, about a minute in real Chrome
node test/run.mjs --only e2e --verbose  # print every viewport and every check
test/regression.sh                      # the release gate, --strict
```

If Playwright or Chrome is unavailable, the `e2e` scope reports **SKIP** with the reason; `--strict` (used by `regression.sh`) turns that into a failure.

## Adding a viewport

Add `[label, width, height]` to the right group in `VIEWPORTS` in [`e2e.mjs`](./lib/suites/e2e.mjs). Keep this table in sync. For a new `@media` threshold, add its −1 / exact / +1 edges to `BREAKPOINTS`. If the new size exposes a fix, add the fix to both places when a rule is duplicated: the external file in `css/` and its inline copy in `index.html`.
