# Test

Local test runner for the static site. The site has **no build step** and the tests keep it that way: plain Node, no devDependencies, no config file. One command runs everything; thin scope wrappers pick a single suite.

Full documentation lives in the root [`README.md`](../README.md) and [`README.tr.md`](../README.tr.md). Commit conventions follow the repository's conventional-commit style.

## Requirements

| Need | Why |
| :--- | :--- |
| Node 18+ | Runner and all suites are `.mjs`; Node 22/24 is what CI uses here |
| Python 3 | `http.server` serves the site exactly like a static host, with root-absolute paths |
| Playwright (global) | The `e2e` and `cross` scopes need it: `npm i -g playwright` |
| Chrome or Chromium | Playwright launches the installed browser via `channel: 'chrome'` — no browser download. `cross` also launches Brave, Chromium and Opera if they are installed, and Playwright's own Firefox and WebKit builds (install with `npx playwright install firefox webkit`) |

If Playwright or a browser is missing, `e2e` reports **SKIP** with the reason instead of crashing. `regression.sh` passes `--strict`, so a skip fails the release gate.

## Contents

| Path | Purpose |
| :--- | :--- |
| [`run.mjs`](./run.mjs) | Single runner. All scopes by default; `--only`, `--list`, `--strict`, `--verbose`, `--fail-fast`. |
| [`smoke.sh`](./smoke.sh) | Fast post-change gate: files, JSON, JS syntax, HTTP, the formula block. |
| [`sanity.sh`](./sanity.sh) | Core domain once over: content shape, TR/EN parity, every `data-i18n` key. |
| [`unit.sh`](./unit.sh) | Shipped render functions and toggles on synthetic input. |
| [`ui.sh`](./ui.sh) | Automated UI: the markup contract read from the HTML. |
| [`integration.sh`](./integration.sh) | i18n + design scripts + real content, wired together in-process. |
| [`e2e.sh`](./e2e.sh) | End to end in real Chrome: journeys, console, network, the full responsive viewport matrix. |
| [`cross.sh`](./cross.sh) | curl-style HTTP over every page and asset, then the same rendering in every browser and engine — Chrome, Brave, Chromium, Opera, Firefox and WebKit (Safari engine). |
| [`regression.sh`](./regression.sh) | The whole suite with `--strict` — release-style pass. |
| [`lib/`](./lib/) | `harness` (assertions), `site` (file shape), `dom` (browser stub + vm), `server`, `browser` (Playwright resolver). |
| [`lib/suites/`](./lib/suites/) | One module per scope; each exports `id`, `title`, `scope`, `run(t, context)`. |
| [`baselines/`](./baselines/) | Six committed viewport screenshots (three designs × 320/390px) for the visual regression diff. |
| [`RESPONSIVE.md`](./RESPONSIVE.md) | The device/breakpoint viewport matrix, what is asserted at each size, the visual baselines and the deliberate exceptions. |

## Scopes

| Scope | Gate | What it proves |
| :--- | :--- | :--- |
| `smoke` | every change | Pages and assets exist, JSON parses, JS compiles, pages answer over HTTP, all three panels load the formula section. |
| `sanity` | every change | Every content file has exactly `tr` + `en` with the same shape; no empty leaves; every key a page asks for resolves in that language. |
| `unit` | every change | Token substitution, HTML escaping, formula placement, cache behaviour, 29-font cycling, per-design storage, theme toggles, failure notices — against the shipped source with made-up input. |
| `ui` | every change | One `h1`, no skipped headings, named buttons and links, unique ids, the ids the scripts write into, metadata, no inline handlers, no third-party scripts. |
| `integration` | every change | Real JSON loaded through the real `i18n.js`; `terminal.js`, `blueprint.js` and `editorial.js` render their panels; language/theme/font switches repaint and persist; **all three designs show the same formula text from `content/formula.json`**. |
| `e2e` | before release | Real Chrome: manifesto and boot log render, details open, skip link focused first, TR/EN + theme + font survive reload, navigation between designs, clean console/network, **55 viewports × 4 views** without overflow, mobile touch targets, an equal-width tab rail that scrolls with the page, no sticky chrome or rule under the top bars, a per-element clipping audit, every picker family rendering the Turkish Latin Extended letters natively, and a visual diff against six committed screenshots (limit 2%). |
| `cross` | before release | Raw HTTP: every page and asset answers 200 with the right content-type, JSON parses, robots/sitemap/CNAME agree, an unknown path 404s. Then every browser on disk (Chrome, Brave, Chromium, Opera) plus Playwright Firefox and WebKit runs the same journeys: the manifesto, the rev date, the tabs, the 404, both redirect stubs, the language switch (TR/EN with the rev label), the theme toggle and the tab switch — all with a clean console. The 55 font faces are fetched over HTTP too. A missing browser is a warning. Set `LIVE_SITE=https://mahirfatih.com` to run the HTTP half against the deployed site as well. |
| `regression` | before release | The formula is not duplicated back into `blueprint.json` or `terminal.js`, documentation numbers are true, sitemap/robots/CNAME agree, unused content keys are reported, no debug leftovers, and every font face covers the required Turkish Latin Extended characters via `fc-scan` (split latin/latin-ext pairs grouped). |

## Run

```bash
node test/run.mjs                 # all eight scopes
node test/run.mjs --only e2e      # one scope
node test/run.mjs --only smoke,ui # several
node test/run.mjs --list          # list scopes
node test/run.mjs --verbose       # print every check

test/smoke.sh                     # equivalent wrapper
test/regression.sh                # everything, --strict
```

Exit code is `1` when any check fails, or when `--strict` is set and a scope was skipped. Unknown scope names exit `2`.

## How it works

- **No copied logic.** `dom.mjs` parses the actual HTML and runs the actual `js/*.js` through `node:vm`; `fetch()` is backed by files in `content/`. A comment or a renamed function does not silently break a test.
- **Strict languages.** `sanity` and `integration` resolve each key in `tr` and `en` separately. The real `i18n.js` falls back to the other language, which would hide a missing translation.
- **Real engine.** `e2e` uses the machine's Chrome through Playwright's `channel: 'chrome'`. There is no downloaded browser; the 55-viewport device matrix runs only in this scope.
- **Fast by default.** The six non-browser scopes finish in well under a second. The browser scope is the last one and is isolated behind its own wrapper.

## Adding a test

1. Put the assertion in the scope that owns the concern; do not create a new scope for a single check.
2. Use the real source through `dom.mjs` or `server.mjs`. Avoid reimplementing site logic inside a test.
3. If a check documents a current limitation, use `t.warn(...)` or name the limitation in the assertion message — a known gap must not be silently "fixed" in the test.
4. Run `test/regression.sh` before committing; keep this file and both root READMEs in sync when scopes change.
5. Do not hand-edit `test/baselines/`. After an intentional visual change, regenerate with `UPDATE_BASELINES=1 node test/run.mjs --only e2e` and review the new PNGs in the diff.
