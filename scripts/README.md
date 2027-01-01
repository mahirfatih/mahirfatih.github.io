# Scripts

Helpers that are not part of the shipped page: screenshot capture, the static
checks, and one entry point that runs them.

Run every command from the repository root.

## Capture — [`capture-screenshots.mjs`](./capture-screenshots.mjs)

Full-page screenshots of every design in both themes, written to
`screenshots/` (gitignored, never committed). It drives the same Chrome and the
same static server as the e2e suite.

| Flag | Default | Meaning |
| :--- | :--- | :--- |
| `--out <dir>` | `screenshots/` | output directory |
| `--design <name>` | `all` | `terminal`, `blueprint`, `editorial`, `404` or `all` |
| `--theme <name>` | `both` | `light`, `dark` or `both` |
| `--lang <code>` | `tr` | `tr` or `en` |
| `--width <px>` | `1440` | viewport width |
| `--height <px>` | `900` | viewport height |
| `--scale <n>` | `1` | device scale factor |

```sh
node scripts/capture-screenshots.mjs
node scripts/capture-screenshots.mjs --design editorial --theme dark
node scripts/capture-screenshots.mjs --width 390 --height 844 --scale 2
```

## Checks — [`checks/`](./checks/)

Static, build-free, no network. Each prints `file:line: rule: message` and exits
non-zero on a finding; `--json` prints a machine-readable receipt.

| Script | Purpose |
| :--- | :--- |
| [`check-sast.mjs`](./checks/check-sast.mjs) | Static security test of the shipped sources: hardcoded secrets, dynamic code (`eval`, `new Function`, `document.write`, string timers), `target="_blank"` without `noopener`, `javascript:` URLs, inline event handlers, and third-party subresources. A false positive is suppressed with `// sast:allow: <reason>`. |
| [`check-links.mjs`](./checks/check-links.mjs) | Documentation drift: every relative link in `README.md` and `README.tr.md` resolves to a file, and every `#fragment` resolves to an explicit `<a id>`, a heading slug, an `id=` or a `data-spa-tab=`. |
| [`check-naming.mjs`](./checks/check-naming.mjs) | File-name convention: every tracked `.js`, `.mjs`, `.css` and `.json` file is kebab-case. |

## Lint — [`lint.sh`](./lint.sh)

```sh
./scripts/lint.sh
```

Runs `node --check` over every tracked script, then the three checks above. No
network and no dependencies beyond Node. The browser suites stay in
[`test/`](../test/README.md): this script is the cheap, commit-time half.

## Minify — [`minify.sh`](./minify.sh)

Measures what a minified build would save, and can write it to a scratch
directory. The site ships unminified (no build step) and GitHub Pages serves it
gzip-compressed, so this is a report by default — the repository is untouched.

```sh
scripts/minify.sh                 # raw / minified / gzip per file
scripts/minify.sh --out <dir>     # also write css/, js/, index.html, 404.html
scripts/minify.sh --json          # machine-readable report
```

The minifier (`minify.mjs`) is deliberately conservative: CSS drops comments and
spaces around `{ } : ; ,` (never `+` or `>`, so `calc()` stays safe); JS only
trims per-line whitespace and blank lines (no comment or regex guessing); HTML
drops comments and collapses between-tag whitespace. Every minified output was
verified: all seven test scopes pass on the minified tree.
