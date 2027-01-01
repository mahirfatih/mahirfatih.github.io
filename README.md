# mahirfatih.github.io

[![Website](https://img.shields.io/badge/website-mahirfatih.com-0969da)](https://mahirfatih.com)
[![Release](https://img.shields.io/github/v/release/mahirfatih/mahirfatih.github.io?label=release&color=0969da)](https://github.com/mahirfatih/mahirfatih.github.io/releases)
[![Fonts](https://img.shields.io/badge/fonts-29%20families%20%C2%B7%2055%20woff2-3ddc84)](./fonts/LICENSES.md)
[![Font license](https://img.shields.io/badge/font%20license-OFL--1.1%20%7C%20MIT-yellow)](./fonts/LICENSES.md)
[![Build](https://img.shields.io/badge/build-none%20%E2%80%94%20no%20step-lightgrey)](#local-development)

| 🎯 Purpose | 🖥️ Designs | 🌐 Languages | 🧱 Build |
| :---: | :---: | :---: | :---: |
| Personal site of Mahir Fatih | Terminal · blueprint · editorial · retro 404 | TR / EN · light / dark | Static — `git push` deploys |

> **New here?** [See the three designs](#designs) · [Run it locally](#local-development) · [Browse the docs](#documentation)

The personal site of **Mahir Fatih** — *Active Builder, Full-Spectrum Coder & Architect* — published from this repository through GitHub Pages at **[mahirfatih.com](https://mahirfatih.com)**.

Three designs share one content layer inside a **single tabbed page**: **terminal**, **blueprint** and **editorial**, plus an always-dark retro **404** on its own file. `blueprint.html` and `editorial.html` are redirect stubs into the page hashes. Plain HTML, CSS and JavaScript — **no build step, no framework, no third-party requests**. Every string lives in JSON, every font is self-hosted.

> **Two things to know first:** assets are referenced with root-absolute paths, so the repository must be served from its root ([local development](#local-development)); and `lang`, `theme` and the per-design font choice live in `localStorage` ([storage keys](#storage-keys)) — no account, backend or telemetry.

---

<a id="contents"></a>

## 🧭 Contents

| # | Section | What it answers |
| :---: | :--- | :--- |
| 01 | [📖 Overview](#overview) | What this repository publishes and how the pieces fit |
| 02 | [✨ Features](#features) | What you get with zero build tooling |
| 03 | [🛠 Tech stack](#tech-stack) | Why each layer was chosen |
| 04 | [🎨 Designs](#designs) | The three pages and their roles |
| 05 | [🔤 Fonts](#fonts) | The 29 families, licences and loading rules |
| 06 | [📂 Project structure](#project-structure) | Where every file lives |
| 07 | [🚀 Local development](#local-development) | Run it on your machine |
| 08 | [⚙️ How it works](#how-it-works) | Runtime content, storage keys, responsibility split |
| 09 | [🌐 Deployment](#deployment) | Push to publish and release history |
| 10 | [✅ Quality checks](#quality-checks) | What was actually verified |
| 11 | [📚 Documentation](#documentation) | Further reading |
| 12 | [📜 License](#license) | Terms for the font assets |

<details>
<summary>🔎 <b>Jump into the details</b></summary>

- [🧩 Content at runtime](#content-layer)
- [📍 Single source of truth](#single-source)
- [🔑 localStorage keys](#storage-keys)
- [📝 Font notes & fallback](#font-notes)
- [🏷️ Release history](#release-history)

</details>

---

<a id="overview"></a>

## 📖 Overview

| | |
| :--- | :--- |
| **Live site** | [mahirfatih.com](https://mahirfatih.com) (custom domain via `CNAME`) |
| **Repository** | `mahirfatih/mahirfatih.github.io` — the GitHub Pages source |
| **Current release** | [v2.1.0](https://github.com/mahirfatih/mahirfatih.github.io/releases/tag/v2.1.0) (tags: `v1.0.0`, `v2.0.0`, `v2.0.1`, `v2.1.0`) |
| **Pages** | `index.html` (three tabbed designs) · `blueprint.html` / `editorial.html` (redirect stubs) · `404.html` (retro, always dark) |
| **Languages** | Turkish + English, switched in place with a `TR / EN` toggle |
| **Stack** | Static HTML5 · CSS3 (custom properties) · vanilla JS · runtime `fetch()` of JSON |
| **Build** | **None** — what you push is what GitHub Pages serves |
| **Weight** | ≈230 KB of HTML + CSS + JS + JSON for the SPA (uncompressed), fonts loaded on demand |

```mermaid
flowchart LR
    subgraph Content["content/ — single source of truth"]
        P["profile.json"]
        T["terminal.json"]
        B["blueprint.json"]
        M["manifesto.json"]
        FM["formula.json"]
        C["contact.json"]
        U["ui.json"]
    end

    I["i18n.js<br/>lang · theme · fetch · paint"]
    F["fonts.js<br/>29 families · per-design choice"]
    SPA["index.html<br/>tabbed SPA · three panels"]
    TR["#terminal panel"]
    BP["#blueprint panel"]
    ED["#editorial panel"]
    STUB["blueprint.html · editorial.html<br/>redirect stubs"]
    N["404.html<br/>retro · always dark"]
    LS[("localStorage<br/>lang · theme · activeTab<br/>font:terminal · font:blueprint · font:editorial")]

    Content --> I
    I --> SPA
    I --> N
    F --> SPA
    SPA --> TR
    SPA --> BP
    SPA --> ED
    STUB -.-> SPA
    LS -.-> I
    LS -.-> F
```

`i18n.js` is design-agnostic: it loads the language, the theme and the JSON, then paints the text. `terminal.js`, `blueprint.js` and `editorial.js` only render what is specific to their own panel; the tab switcher is `js/spa.js` and the pre-paint boot is `js/boot.js`.

---

<a id="features"></a>

## ✨ Features

- **Three designs, one content layer** — one tabbed `index.html` renders a terminal session (status bar, boot logs, manifesto, quote), an engineering sheet (coordinate frame `1–8` × `A–F`, registration marks, scale bar, toolbar, title block) and a reading-focused editorial layout (epigraph, stats, stack chips, contact cards). All three read the same `content/*.json`.
- **TR / EN toggle** — instant, no reload, no router. `data-lang` on `<html>`, strings resolved from `content/*.json`.
- **Light / dark theme** — `data-theme` on `<html>`, persisted, `color-scheme` kept in sync so form controls and scrollbars follow.
- **Font picker, remembered per design** — 29 families behind an `Aa · family ⌄` button; the choice is stored per design (`font:terminal` / `font:blueprint` / `font:editorial`), so the terminal can stay on JetBrains Mono while the other two use IBM Plex Sans.
- **Zero build step** — no bundler, no transpiler, no `node_modules`. Content is fetched at runtime; `git push` is the deploy.
- **Self-hosted fonts only** — 55 `woff2` files (4.3 MB library). Most faces are subset to Latin + Latin Extended so Turkish `ğ ş İ ı ç ö ü` renders correctly; OpenMono Nerd ships larger full files for icon coverage. No Google Fonts, no CDN, no tracking.
- **Responsive 280 px → 4K** — 55 viewports across phone portrait/landscape, tablet, desktop and both sides of every breakpoint; no horizontal overflow, 24×24 mobile touch targets, and three equal-width tabs that never scroll sideways.
- **Honest SEO** — only the home page is `index, follow`; the `blueprint.html` / `editorial.html` stubs and `404.html` are `noindex, follow`, with canonicals pointing at `#blueprint` and `#editorial`. `sitemap.xml` and `robots.txt` point at the root URL only, with `og-image`, description and `theme-color` meta in place.
- **Accessibility basics** — skip link that follows the active panel, `aria-pressed` on toggles, arrow-key tab navigation, visible `:focus-visible` outlines, `prefers-reduced-motion` respected, `.sr-only` headings for screen readers.

---

<a id="tech-stack"></a>

## 🛠 Tech stack

| Layer | Choice | Why |
| :--- | :--- | :--- |
| Markup | HTML5, one tabbed SPA + 404 | No templating: three panels in one document, two redirect stubs |
| Styling | CSS3 custom properties + 5 stylesheets | `base.css` holds reset, theme mechanism and `@font-face`; terminal, blueprint, editorial and 404 own one file each |
| Logic | Vanilla JS, 5 IIFE modules | No framework, no dependencies, `use strict` throughout |
| Content | JSON fetched at runtime | One source for both languages and all three designs |
| Fonts | `woff2`, self-hosted | Zero third-party requests; full license trail in `fonts/LICENSES.md` |
| Hosting | GitHub Pages + `CNAME` | Free, versioned, deploys on push to `main` |
| Build | **Nothing** | The repository *is* the artifact |

---

<a id="designs"></a>

## 🎨 Designs

| Page | Design | Default font | Robots | Notes |
| :--- | :--- | :--- | :--- | :--- |
| [`index.html#terminal`](./index.html#terminal) | Terminal | JetBrains Mono | `index, follow` | Status bar, boot logs, manifesto, quote, contact channels; icon-led controls |
| [`index.html#blueprint`](./index.html#blueprint) | Blueprint | IBM Plex Sans | `index, follow` | Coordinate strips, regmarks, scale bar, toolbar, print sheet |
| [`index.html#editorial`](./index.html#editorial) | Editorial | IBM Plex Sans | `index, follow` | Reading layout, epigraph, stats, stack chips, contact cards |
| [`404.html`](./404.html) | Retro CRT | JetBrains Mono | `noindex, follow` | Always dark, loads only `i18n.js` (no font picker) |

Every panel carries `data-design` on `<html>` so styling, storage keys and behaviour stay isolated. Switching designs uses the tab bar (`>_`, set square, `Aa` icons) and a URL hash; browser back/forward and deep links work. `blueprint.html` and `editorial.html` simply redirect to their hashes.

---

<a id="fonts"></a>

## 🔤 Fonts

29 families — **26 monospace, 1 pixel + 2 sans** — in 55 self-hosted `woff2` files under [`fonts/`](./fonts/). Each was taken from its upstream project, re-encoded to `woff2` and subset to Latin + Latin Extended; that subsetting and conversion are the only modifications. Every face covers the Turkish letters of Latin Extended-A (`ğ ş İ ı ç ö ü`); the release gate renders them and fails if a glyph falls back to the system font. Full license texts and copyright lines live in **[`fonts/LICENSES.md`](./fonts/LICENSES.md)**.

| # | Font | Kind | Weights | License | Upstream |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | JetBrains Mono | mono | 400–700 | OFL-1.1 | [JetBrains/JetBrainsMono](https://github.com/JetBrains/JetBrainsMono) |
| 2 | Cousine | mono | 400 · 700 | OFL-1.1 | [google/fonts · cousine](https://github.com/google/fonts/tree/main/ofl/cousine) |
| 3 | Cascadia Code | mono | 400 · 700 | OFL-1.1 | [microsoft/cascadia-code](https://github.com/microsoft/cascadia-code) |
| 4 | Fira Code | mono | 400 · 700 | OFL-1.1 | [tonsky/FiraCode](https://github.com/tonsky/FiraCode) |
| 5 | Hack | mono | 400 · 700 | MIT + Bitstream Vera | [source-foundry/Hack](https://github.com/source-foundry/Hack) |
| 6 | Victor Mono | mono | 400 · 700 | OFL-1.1 | [rubjo/victor-mono](https://github.com/rubjo/victor-mono) |
| 7 | IBM Plex Mono | mono | 400 · 700 | OFL-1.1 | [IBM/plex](https://github.com/IBM/plex) |
| 8 | Inconsolata | mono | 400 · 700 | OFL-1.1 | [googlefonts/Inconsolata](https://github.com/googlefonts/Inconsolata) |
| 9 | Maple Mono | mono | 400 · 700 | OFL-1.1 | [subframe7536/maple-font](https://github.com/subframe7536/maple-font) |
| 10 | Geist Mono | mono | 400 · 700 | OFL-1.1 | [vercel/geist-font](https://github.com/vercel/geist-font) |
| 11 | Departure Mono | mono | 400 | MIT | [rektdeckard/departure-mono](https://github.com/rektdeckard/departure-mono) |
| 12 | Tiny5 | pixel | 400 | OFL-1.1 | [google/fonts · tiny5](https://github.com/google/fonts/tree/main/ofl/tiny5) |
| 13 | Monaspace (Argon) | mono | 400 · 700 | OFL-1.1 | [githubnext/monaspace](https://github.com/githubnext/monaspace) |
| 14 | Commit Mono | mono | 400 · 700 | MIT | [eigilnikolajsen/commit-mono](https://github.com/eigilnikolajsen/commit-mono) |
| 15 | Source Code Pro | mono | 400 · 700 | OFL-1.1 | [adobe-fonts/source-code-pro](https://github.com/adobe-fonts/source-code-pro) |
| 16 | Martian Mono | mono | 400 · 700 | OFL-1.1 | [google/fonts · martianmono](https://github.com/google/fonts/tree/main/ofl/martianmono) |
| 17 | Space Mono | mono | 400 · 700 | OFL-1.1 | [google/fonts · spacemono](https://github.com/google/fonts/tree/main/ofl/spacemono) |
| 18 | Atkinson Hyperlegible Mono | mono | 400 · 700 | OFL-1.1 | [googlefonts/atkinson-hyperlegible](https://github.com/googlefonts/atkinson-hyperlegible) |
| 19 | Intel One Mono | mono | 400 · 700 | OFL-1.1 | [intel/intel-one-mono](https://github.com/intel/intel-one-mono) |
| 20 | Overpass Mono | mono | 400 · 700 | OFL-1.1 | [RedHatBrand/Overpass](https://github.com/RedHatBrand/Overpass) |
| 21 | Fragment Mono | mono | 400 | OFL-1.1 | [weiweihuanghuang/fragment-mono](https://github.com/weiweihuanghuang/fragment-mono) |
| 22 | Azeret Mono | mono | 400 · 700 | OFL-1.1 | [displaay/Azeret](https://github.com/displaay/Azeret) |
| 23 | Recursive (Mono) | mono | 400 · 700 | OFL-1.1 | [ArrowType/recursive](https://github.com/ArrowType/recursive) |
| 24 | Spline Sans Mono | mono | 400 · 700 | OFL-1.1 | [SorkinType/SplineSansMono](https://github.com/SorkinType/SplineSansMono) |
| 25 | Noto Sans Mono | mono | 400 · 700 | OFL-1.1 | [notofonts/latin-greek-cyrillic](https://github.com/notofonts/latin-greek-cyrillic) |
| 26 | OpenMono | mono | 400 · 700 | OFL-1.1 | [anomalyco/openmono](https://github.com/anomalyco/openmono) |
| 27 | OpenMono Nerd | mono | 400 · 700 | OFL-1.1 | [anomalyco/openmono](https://github.com/anomalyco/openmono) |
| 28 | IBM Plex Sans | sans | 400–700 | OFL-1.1 | [IBM/plex](https://github.com/IBM/plex) |
| 29 | IBM Plex Sans Condensed | sans | 400–700 | OFL-1.1 | [IBM/plex](https://github.com/IBM/plex) |

<a id="font-notes"></a>

### 📝 Notes

- **Only redistributable faces.** Proprietary system fonts (for example Apple's SF Mono) are deliberately absent — no legitimate open distribution exists for them, so they were never vendored.
- **Fallback is built in.** If a face fails to load, `css/base.css` falls back to `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (or the system UI stack for the sans families).
- **Only the active family loads.** The library is 4.3 MB on disk, but a page fetches just its own family — a Latin subset is ~31–40 KB.

---

<a id="project-structure"></a>

## 📂 Project structure

```text
mahirfatih.github.io/
├── index.html                 # Tabbed SPA — terminal / blueprint / editorial panels, index/follow
├── blueprint.html             # Redirect stub → /#blueprint (noindex/follow)
├── editorial.html             # Redirect stub → /#editorial (noindex/follow)
├── 404.html                   # Retro CRT error page — always dark, noindex, i18n.js only
├── CNAME                      # Custom domain → mahirfatih.com
├── .nojekyll                  # GitHub Pages: serve the files as-is, skip Jekyll
├── robots.txt                 # Allow all crawlers + pointer to the sitemap
├── sitemap.xml                # Canonical root URL only (lastmod maintained by hand)
├── content/                   # THE content layer — every user-visible string, TR + EN
│   ├── profile.json           # name, identity, start years, version, meta.rev
│   ├── terminal.json          # status bar, boot logs, quote, prompts, credits
│   ├── blueprint.json         # sheet line, title block, axis labels, scale, notes
│   ├── manifesto.json         # manifesto paragraphs (limited inline HTML allowed)
│   ├── formula.json           # core-principle block: tags, both expressions, legend, explanation
│   ├── editorial.json         # editorial copy: eyebrow, section notes, stack, channel labels
│   ├── contact.json           # 6 direct channels + publications link
│   └── ui.json                # control/aria labels shared by all three designs
├── css/
│   ├── base.css               # reset · theme mechanism · typography · focus rings · 55 @font-face
│   ├── terminal.css           # design 1 (+ landscape and print media queries)
│   ├── blueprint.css          # design 2 (coordinate frame, scale bar, toolbar, print)
│   ├── editorial.css          # design 3: reading layout, formula block, contact cards
│   └── 404.css                # the always-dark retro window
├── js/
│   ├── i18n.js                # language · theme · content loading · text painting (design-agnostic)
│   ├── fonts.js               # 29-family picker, preference stored per design
│   ├── terminal.js            # design 1: boot logs, manifesto + formula block rendering
│   ├── blueprint.js           # design 2: dimension year only (the rest comes from JSON)
│   └── editorial.js           # design 3: manifesto + formula + epigraph, stack and contact cards
├── fonts/                     # 55 self-hosted woff2 files (4.3 MB)
│   └── LICENSES.md            # per-font license, copyright and upstream link + OFL-1.1 / MIT full text
├── images/                    # favicon.png · favicon.svg · og-image.png
├── test/                      # zero-dependency runner + seven scopes (see test/README.md)
│   ├── run.mjs                # single runner: --only, --list, --strict, --verbose
│   ├── *.sh                   # one wrapper per scope; regression.sh runs everything
│   ├── RESPONSIVE.md          # 55-viewport matrix and the rules it guards
│   └── lib/                   # harness, site/dom/server/browser helpers + suites/
├── scripts/                   # local helpers — screenshots + static checks (scripts/README.md)
│   ├── capture-screenshots.mjs # full-page captures → screenshots/ (gitignored, never pushed)
│   ├── lint.sh                # node --check + the three static checks
│   ├── minify.sh              # raw / minified / gzip report (+ --out; repo untouched)
│   └── checks/                # check-sast · check-links · check-naming
└── .gitignore                 # local-only paths: DOMAINS.md, screenshots/
```

130 tracked files: ~3 140 lines of HTML/CSS/JS, 323 lines of content JSON, 55 font files, a zero-dependency test suite, plus this README and its Turkish twin.

---

<a id="local-development"></a>

## 🚀 Local development

```bash
git clone https://github.com/mahirfatih/mahirfatih.github.io.git
cd mahirfatih.github.io
python3 -m http.server 8000
# → http://localhost:8000
```

Any static server works (`npx serve`, `php -S`, nginx…). Serve from the repository root — the pages reference assets with **root-absolute paths** (`/css/…`, `/js/…`, `/fonts/…`), so opening `index.html` over `file://` will not load content or fonts.

There is nothing to install, compile or bundle. Requirements: a browser and a static file server.

---

<a id="how-it-works"></a>

## ⚙️ How it works

<a id="content-layer"></a>

### 🧩 Content at runtime

The SPA `fetch()`es the JSON it needs from `content/` and paints it through `i18n.js`. Add or edit copy there — the HTML never hardcodes user-visible text beyond fallbacks.

The formula block is the case that used to break this rule: its strings were copy-pasted into `terminal.js` and `content/blueprint.json`. They now live once in `content/formula.json`; each design keeps its own markup and reads the text from there.

<a id="single-source"></a>

### 📍 What lives where (single source of truth)

| Visible item | File / key | Note |
| :--- | :--- | :--- |
| Name, identity line | `content/profile.json` → `name`, `identity` | TR/EN |
| Version badge (`v5.8.0-beta.1`) | `content/profile.json` → `version` | `index.html` fallback is only `v…`; change the version in JSON |
| Codename (`STILL BUILDING`) | `content/terminal.json` → `statusRight` | TR/EN |
| Status bar left text | `content/terminal.json` → `statusLeft` | Small HTML fallback exists |
| Manifesto revision date | `content/profile.json` → `meta.rev` | One value, language-neutral; the content strings carry `{REV}` and i18n.js substitutes it (`terminal.manifestoVersion`, `blueprint.sheetLine` / `heroNote`, `editorial.manifestoNote`). Update after editing the manifesto |
| Boot logs | `content/terminal.json` → `logs[]` | `{NOW}` = month, `{WORK_YEARS}` / `{CODE_YEARS}` derived from `profile.json` start years |
| Epigraph | `content/terminal.json` → `quote` | TR/EN |
| Manifesto paragraphs | `content/manifesto.json` → `tr[]` / `en[]` | Limited `<strong>` / `<em>` allowed |
| Core-principle formula | `content/formula.json` → `tagClosed`, `tagOpen`, `sub`, `summary`, `simple`, `extended`, `step`, `legend.*`, `explain` | One file for all three panels: `terminal.js` builds the markup, the blueprint panel paints `data-i18n="formula.*"`, `editorial.js` renders the reading version |
| Blueprint sheet line / scale note | `content/blueprint.json` → `sheetLine`, `heroNote` | Keep the static fallbacks in the blueprint panel of `index.html` in sync |
| Blueprint axis end year | automatic — `js/blueprint.js` (`blueprint-dimension-end-year`) | Never written by hand |
| Blueprint / editorial initial font | `js/fonts.js` + SPA early boot | Defaults to Plex Sans via `font:blueprint` / `font:editorial` |
| Contact / publications | `content/contact.json` | TR/EN |
| Control and aria labels | `content/ui.json` | Shared by all three designs |
| `sitemap.xml` `lastmod` | `sitemap.xml` | Updated by hand |

<a id="storage-keys"></a>

### 🔑 Storage keys

All namespaced, all `localStorage`:

| Key | Values | Owner |
| :--- | :--- | :--- |
| `lang` | `tr` · `en` | `i18n.js` |
| `theme` | `light` · `dark` | `i18n.js` |
| `font:terminal` | any of the 29 family ids | `fonts.js` |
| `font:blueprint` | any of the 29 family ids | `fonts.js` |
| `font:editorial` | any of the 29 family ids | `fonts.js` |
| `activeTab` | `terminal` · `blueprint` · `editorial` | inline SPA switcher in `index.html` |

`fonts.js` builds its key from `document.documentElement`'s `data-design` attribute, which is why the three panels remember different fonts. `activeTab` restores the last design on a fresh visit. The 404 page shares the terminal's styling but loads no font picker.

### 🧱 Responsibility split

`i18n.js` = language, theme, content, painting. `fonts.js` = the family list and `data-font`. `terminal.js` / `blueprint.js` / `editorial.js` = only what is unique to their panel. `js/spa.js` owns the tabs and hashes; `js/boot.js` resolves the initial tab/theme/font before first paint. Nothing cross-imports.

---

<a id="deployment"></a>

## 🌐 Deployment

Pushing to `main` publishes — GitHub Pages builds the repository as static files (no workflow file, no Jekyll thanks to `.nojekyll`) and serves them under `mahirfatih.com` from the `CNAME` record.

```bash
git checkout main
git add .
git commit -m "Update copy in content/terminal.json"
git push origin main      # → live at https://mahirfatih.com
```

<a id="release-history"></a>

### 🏷️ Release history

Tagged releases live in [GitHub Releases](https://github.com/mahirfatih/mahirfatih.github.io/releases); unreleased work on `main` is listed here too:

| Tag | Commit | Meaning |
| :--- | :--- | :--- |
| [`v1.0.0`](https://github.com/mahirfatih/mahirfatih.github.io/releases) | `1b601db` | Before the restructure: single-file terminal design |
| [`v2.0.0`](https://github.com/mahirfatih/mahirfatih.github.io/releases/tag/v2.0.0) | `d2d3795` | Two designs, shared JSON content, 26 self-hosted fonts |
| [`v2.0.1`](https://github.com/mahirfatih/mahirfatih.github.io/releases/tag/v2.0.1) | `3eb0a31` | Runtime year/month tokens, manifesto revision, Plex Sans default on blueprint |
| [`v2.1.0`](https://github.com/mahirfatih/mahirfatih.github.io/releases/tag/v2.1.0) | `d9820ad` | Tabbed SPA with a third editorial design, icon-led terminal controls and a 50-viewport responsive matrix |
| [`main` (unreleased)](https://github.com/mahirfatih/mahirfatih.github.io/commits/main) | `HEAD` | No sticky chrome or rules under the top bars, anchored rail labels, six visual baselines, Tiny5 pixel font and a Latin Extended render gate |

---

<a id="quality-checks"></a>

## ✅ Quality checks

- **Responsive:** all three designs and `404.html` verified at 55 viewports — phone portrait and landscape, tablet, desktop up to 4K, and both sides of every CSS breakpoint. No horizontal overflow at any size; mobile touch targets are at least 24×24 and the three tabs always share the width equally without sideways scrolling — see **[test/RESPONSIVE.md](./test/RESPONSIVE.md)**.
- **Console:** no errors or warnings on any page.
- **Network:** zero third-party requests; fonts, images and content all come from this origin.
- **Links:** `robots.txt`, `sitemap.xml`, `og-image` and every font path return HTTP 200 in production.
- **Content keys:** every `data-i18n` key on both pages resolves in TR and EN — no empty or orphaned strings.
- **Static checks:** `./scripts/lint.sh` parses every tracked script and runs three build-free checks — no hardcoded secret, dynamic code or third-party subresource; no broken relative link or `#fragment` in either README; every script, stylesheet and JSON file is kebab-case.

<a id="tests"></a>

### 🧪 Test suites

`node test/run.mjs` runs seven scopes — **smoke, sanity, unit, ui, integration, e2e, regression** — in that order, cheap first. No build step and no devDependencies: the runner uses plain Node, a DOM stub and `http.server`; only `e2e` drives a browser (Playwright with the machine's Chrome). `test/regression.sh` is the release gate: it runs everything with `--strict`, so a skipped browser scope fails.

| Scope | Gate | Covers |
| :--- | :--- | :--- |
| Smoke / Sanity | every change | files, JSON, JS syntax, HTTP; TR/EN shape and every `data-i18n` key |
| Unit / UI | every change | render functions and toggles on synthetic input; markup, names, ids, metadata |
| Integration | every change | real content through `i18n.js` + all three panels; one formula text, three markups |
| E2E | before release | real Chrome journeys, console/network clean, 55 viewports × 4 views, mobile touch targets, an equal-width tab rail that scrolls with the page, no sticky chrome or rule under the top bars, a per-element clipping audit and six committed visual baselines |
| Regression | before release | no reintroduced duplication, true doc numbers, public surface |

Run `node test/run.mjs --only e2e` for one scope; see **[test/README.md](./test/README.md)** for the full contract.

---

<a id="documentation"></a>

## 📚 Documentation

- **[`fonts/LICENSES.md`](./fonts/LICENSES.md)** — the font register: 27 rows with license, copyright and upstream link, plus the full SIL OFL 1.1 and MIT/Bitstream Vera texts.
- **[`test/README.md`](./test/README.md)** — the seven test scopes, how to run them and what each one proves.
- **[`test/RESPONSIVE.md`](./test/RESPONSIVE.md)** — the device/breakpoint viewport matrix and the rules it guards.
- **[`scripts/README.md`](./scripts/README.md)** — screenshot capture, the three static checks, `lint.sh` and `minify.sh`.

---

<a id="license"></a>

## 📜 License

Font assets are distributed under the licenses listed in [`fonts/LICENSES.md`](./fonts/LICENSES.md) — **SIL OFL 1.1** and **MIT / Bitstream Vera** — with their upstream copyright notices intact.

---

**Türkçe:** [README.tr.md](./README.tr.md)
