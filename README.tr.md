# mahirfatih.github.io

[![Website](https://img.shields.io/badge/website-mahirfatih.com-0969da)](https://mahirfatih.com)
[![Release](https://img.shields.io/github/v/release/mahirfatih/mahirfatih.github.io?label=release&color=0969da)](https://github.com/mahirfatih/mahirfatih.github.io/releases)
[![Fonts](https://img.shields.io/badge/fonts-27%20aile%20%C2%B7%2051%20woff2-3ddc84)](./fonts/LICENSES.md)
[![Font license](https://img.shields.io/badge/font%20license-OFL--1.1%20%7C%20MIT-yellow)](./fonts/LICENSES.md)
[![Build](https://img.shields.io/badge/build-yok%20%E2%80%94%20ad%C4%B1m%20yok-lightgrey)](#yerel-gelistirme)

| 🎯 Amaç | 🖥️ Tasarımlar | 🌐 Diller | 🧱 Build |
| :---: | :---: | :---: | :---: |
| Mahir Fatih'in kişisel sitesi | Terminal · blueprint · editorial · retro 404 | TR / EN · açık / koyu | Statik — `git push` yayındır |

> **Yeni misin?** [Üç tasarıma bak](#tasarimlar) · [Yerelde çalıştır](#yerel-gelistirme) · [Dokümanlara göz at](#dokumantasyon)

**Mahir Fatih** — *Active Builder, Full-Spectrum Coder & Architect* — kişisel sitesi. Bu depodan GitHub Pages ile yayınlanır: **[mahirfatih.com](https://mahirfatih.com)**.

Üç tasarım **tek bir sekmeli sayfada** ortak bir içerik katmanını paylaşıyor: **terminal**, **blueprint** ve **editorial**; ayrı dosyada her zaman koyu, retro bir **404** daha var. `blueprint.html` ve `editorial.html` sayfa hash'lerine yönlendiren stub'lardır. Saf HTML, CSS ve JavaScript — **build adımı yok, framework yok, üçüncü taraf istek yok**. Her metin JSON'da, her yazı tipi kendi sunucumuzda (self-hosted).

> **İki şeyi bilerek başla:** varlıklar kök-kesin yollarla çağrılır, bu yüzden depo kökten sunulmalı ([yerel geliştirme](#yerel-gelistirme)); `lang`, `theme` ve tasarıma özel font seçimi `localStorage`'da tutulur ([depolama anahtarları](#depolama-anahtarlari)) — hesap, sunucu veya telemetri yok.

---

<a id="icerikler"></a>

## 🧭 İçindekiler

| # | Bölüm | Ne yanıtlar? |
| :---: | :--- | :--- |
| 01 | [📖 Genel bakış](#genel-bakis) | Bu depo ne yayınlar, parçalar nasıl oturur |
| 02 | [✨ Özellikler](#ozellikler) | Sıfır build aracıyla ne gelir |
| 03 | [🛠 Teknolojiler](#teknoloji) | Her katman neden seçildi |
| 04 | [🎨 Tasarımlar](#tasarimlar) | Üç sayfa ve rolleri |
| 05 | [🔤 Fontlar](#fontlar) | 29 aile, lisanslar ve yükleme kuralları |
| 06 | [📂 Klasör yapısı](#klasor-yapisi) | Her dosya nerede |
| 07 | [🚀 Yerel geliştirme](#yerel-gelistirme) | Makinede çalıştır |
| 08 | [⚙️ Nasıl çalışıyor](#nasil-calisir) | Çalışma anında içerik, depolama, sorumluluk ayrımı |
| 09 | [🌐 Yayın](#yayin) | Push ile yayın ve sürüm geçmişi |
| 10 | [✅ Kalite kontrolleri](#kalite-kontrolleri) | Gerçekte ne doğrulandı |
| 11 | [📚 Dokümantasyon](#dokumantasyon) | Daha fazla okuma |
| 12 | [📜 Lisans](#lisans) | Font varlıklarının koşulları |

<details>
<summary>🔎 <b>Ayrıntılara atla</b></summary>

- [🧩 Çalışma anında içerik](#icerik-calisma-aninda)
- [📍 Tek kaynak](#tek-kaynak)
- [🔑 localStorage anahtarları](#depolama-anahtarlari)
- [📝 Font notları ve yedek](#font-notlari)
- [🏷️ Sürüm geçmişi](#surum-gecmisi)

</details>

---

<a id="genel-bakis"></a>

## 📖 Genel bakış

| | |
| :--- | :--- |
| **Canlı site** | [mahirfatih.com](https://mahirfatih.com) (`CNAME` ile özel alan adı) |
| **Depo** | `mahirfatih/mahirfatih.github.io` — GitHub Pages kaynağı |
| **Güncel sürüm** | [v2.1.0](https://github.com/mahirfatih/mahirfatih.github.io/releases/tag/v2.1.0) (etiketler: `v1.0.0`, `v2.0.0`, `v2.0.1`, `v2.1.0`) |
| **Sayfalar** | `index.html` (üç sekmeli tasarım) · `blueprint.html` / `editorial.html` (yönlendirme stub'ları) · `404.html` (retro, her zaman koyu) |
| **Diller** | Türkçe + İngilizce, `TR / EN` düğmesiyle yerinde geçiş |
| **Teknoloji** | Statik HTML5 · CSS3 (custom properties) · saf JS · çalışma anında JSON `fetch()` |
| **Build** | **Yok** — ne itersen GitHub Pages onu yayınlar |
| **Ağırlık** | SPA için ≈230 KB HTML + CSS + JS + JSON (sıkıştırılmamış), fontlar ihtiyaçta yüklenir |

```mermaid
flowchart LR
    subgraph Content["content/ — tek bilgi kaynağı"]
        P["profile.json"]
        T["terminal.json"]
        B["blueprint.json"]
        M["manifesto.json"]
        FM["formula.json"]
        C["contact.json"]
        U["ui.json"]
    end

    I["i18n.js<br/>dil · tema · yükleme · baskı"]
    F["fonts.js<br/>29 aile · tasarıma özel seçim"]
    SPA["index.html<br/>sekmeli SPA · üç panel"]
    TR["#terminal paneli"]
    BP["#blueprint paneli"]
    ED["#editorial paneli"]
    STUB["blueprint.html · editorial.html<br/>yönlendirme stub'ları"]
    N["404.html<br/>retro · her zaman koyu"]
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

`i18n.js` tasarım bilmez: dili, temayı ve JSON'u yükler, metni basar. `terminal.js`, `blueprint.js` ve `editorial.js` yalnızca kendi panellerine özgü olanı çizer; sekme değiştirici `js/spa.js`, boyamadan önceki boot `js/boot.js` içindedir.

---

<a id="ozellikler"></a>

## ✨ Özellikler

- **Üç tasarım, tek içerik katmanı** — tek bir sekmeli `index.html` terminal oturumunu (durum çubuğu, açılış logları, manifesto, alıntı), teknik resim sayfasını (koordinat çerçevesi `1–8` × `A–F`, registrasyon işaretleri, ölçek çubuğu, araç çubuğu, antet bloğu) ve okuma odaklı editoryal düzeni (epigraf, istatistikler, yığın etiketleri, iletişim kartları) çizer. Üçü de aynı `content/*.json` dosyalarını okur.
- **TR / EN geçişi** — anında, yeniden yükleme yok, yönlendirici yok. `<html>` üzerinde `data-lang`; metinler `content/*.json` içinden gelir.
- **Açık / koyu tema** — `<html>` üzerinde `data-theme`, kalıcı; `color-scheme` senkron olduğu için form denetimleri ve kaydırma çubukları da temaya uyar.
- **Tasarıma göre hatırlanan yazı tipi seçimi** — `Aa · aile ⌄` düğmesinin ardında 29 aile; seçim ayrı anahtarlarda tutulur (`font:terminal` / `font:blueprint` / `font:editorial`), terminal JetBrains Mono'da kalıp diğer ikisi IBM Plex Sans'e geçebilir.
- **Sıfır build adımı** — paketleyici, transpilatör, `node_modules` yok. İçerik çalışma anında çekilir; deploy = `git push`.
- **Yalnızca self-hosted font** — 55 `woff2` (4.3 MB kütüphane). Çoğu yüz Latin + Latin Extended'a alt kümelendi; böylece Türkçe `ğ ş İ ı ç ö ü` doğru görünür. OpenMono Nerd ikon kapsamı için daha büyük tam dosyalar içerir. Google Fonts yok, CDN yok, izleme yok.
- **280 px → 4K duyarlı** — telefon (dikey/yatay), tablet, masaüstü ve her kırılma noktasının iki yanında 55 çözünürlük doğrulandı: yatay taşma yok, mobilde 24×24 dokunma hedefleri ve yana kaymayan, eşit genişlikli üç sekme.
- **Dürüst SEO** — yalnızca ana sayfa `index, follow`; `blueprint.html` / `editorial.html` stub'ları ve `404.html` `noindex, follow`, canonical bağlantıları `#blueprint` ve `#editorial`'i gösterir. `sitemap.xml` ve `robots.txt` yalnızca kök URL'yi gösterir; `og-image`, açıklama ve `theme-color` meta yerinde.
- **Erişilebilirlik temelleri** — aktif panele uyan içeriğe geç bağlantısı, anahtarlarda `aria-pressed`, ok tuşlarıyla sekme gezinmesi, görünür `:focus-visible` çerçeveleri, `prefers-reduced-motion` desteği, ekran okuyucular için `.sr-only` başlıklar.

---

<a id="teknoloji"></a>

## 🛠 Teknolojiler

| Katman | Seçim | Neden |
| :--- | :--- | :--- |
| İşaret dili | HTML5, sekmeli tek SPA + 404 | Şablonlama yok: üç panel tek dosyada, iki yönlendirme stub'ı |
| Stil | CSS3 custom properties + 5 stil dosyası | `base.css` reset, tema mekanizması ve `@font-face` tutar; terminal, blueprint, editorial ve 404'ün birer dosyası var |
| Mantık | Saf JS, 5 IIFE modülü | Framework yok, bağımlılık yok, her yerde `use strict` |
| İçerik | Çalışma anında çekilen JSON | İki dil ve üç tasarım için tek kaynak |
| Fontlar | `woff2`, self-hosted | Üçüncü taraf istek yok; tam lisans izi `fonts/LICENSES.md` içinde |
| Barındırma | GitHub Pages + `CNAME` | Ücretsiz, sürümlü, `main`'e push ile yayına girer |
| Build | **Hiçbir şey** | Depo kendisi çıktıdır |

---

<a id="tasarimlar"></a>

## 🎨 Tasarımlar

| Sayfa | Tasarım | Varsayılan font | Robots | Notlar |
| :--- | :--- | :--- | :--- | :--- |
| [`index.html#terminal`](./index.html#terminal) | Terminal | JetBrains Mono | `index, follow` | Durum çubuğu, açılış logları, manifesto, alıntı, iletişim kanalları; ikonlu denetimler |
| [`index.html#blueprint`](./index.html#blueprint) | Blueprint | IBM Plex Sans | `index, follow` | Koordinat şeritleri, regmark'lar, ölçek çubuğu, araç çubuğu, baskı sayfası |
| [`index.html#editorial`](./index.html#editorial) | Editorial | IBM Plex Sans | `index, follow` | Okuma düzeni, epigraf, istatistikler, yığın etiketleri, iletişim kartları |
| [`404.html`](./404.html) | Retro CRT | JetBrains Mono | `noindex, follow` | Her zaman koyu, yalnızca `i18n.js` yükler (font seçici yok) |

Her panel `<html>` üzerinde `data-design` taşır; böylece stil, depolama anahtarları ve davranış ayrışır. Tasarımlar arası geçiş sekme çubuğu (`>_`, gönye, `Aa` ikonları) ve URL hash'i ile olur; tarayıcı geri/ileri ve doğrudan bağlantılar çalışır. `blueprint.html` ve `editorial.html` yalnızca kendi hash'lerine yönlendirir.

---

<a id="fontlar"></a>

## 🔤 Fontlar

29 aile — **26 monospace, 1 pixel + 2 sans** — [`fonts/`](./fonts/) altında 55 adet self-hosted `woff2` dosyası. Her biri üst projesinden alındı, `woff2`'ye çevrildi ve Latin + Latin Extended'a alt kümelendi; alt kümeleme ve format dönüşümü tek yapılan değişikliktir. Her aile Latin Extended-A'nın Türkçe harflerini (`ğ ş İ ı ç ö ü`) içerir; yayın kapısı bunları çizip bir glif sistem fontuna düştüğünde başarısız olur. Tam lisans metinleri ve telif satırları **[`fonts/LICENSES.md`](./fonts/LICENSES.md)** içinde.

| # | Font | Tür | Ağırlıklar | Lisans | Kaynak |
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

<a id="font-notlari"></a>

### 📝 Notlar

- **Yalnızca yeniden dağıtılabilir aileler.** Tescilli sistem fontları (ör. Apple'ın SF Mono'su) bilinçli olarak yok — bunlar için meşru bir açık dağıtım yolunun olmaması yeterli sebep; hiç eklenmedi.
- **Yedek yerleşik.** Bir font yüklenemezse `css/base.css` içindeki yedeğe düşer: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (sans aileler için sistem arayüz yığını).
- **Yalnızca etkin aile yüklenir.** Kütüphane diskte 4.3 MB; bir sayfa kendi ailesini çeker — Latin alt kümesi ≈31–40 KB.

---

<a id="klasor-yapisi"></a>

## 📂 Klasör yapısı

```text
mahirfatih.github.io/
├── index.html                 # Sekmeli SPA — terminal / blueprint / editorial panelleri, index/follow
├── blueprint.html             # Yönlendirme stub'ı → /#blueprint (noindex/follow)
├── editorial.html             # Yönlendirme stub'ı → /#editorial (noindex/follow)
├── 404.html                   # Retro CRT hata sayfası — her zaman koyu, noindex, yalnızca i18n.js
├── CNAME                      # Özel alan adı → mahirfatih.com
├── .nojekyll                  # GitHub Pages: dosyalar aynen sunulsun, Jekyll işlemesin
├── robots.txt                 # Tüm botlara izin + sitemap bağlantısı
├── sitemap.xml                # Yalnızca kök URL (lastmod elle güncellenir)
├── content/                   # İÇERİK katmanı — görünen her metin, TR + EN
│   ├── profile.json           # ad, kimlik, başlangıç yılları, sürüm, meta.rev
│   ├── terminal.json          # durum çubuğu, açılış logları, alıntı, istemler, künye
│   ├── blueprint.json         # sayfa satırı, antet bloğu, eksen etiketleri, ölçek, notlar
│   ├── manifesto.json         # manifesto paragrafları (sınırlı satır içi HTML)
│   ├── formula.json           # temel ilke bloğu: etiketler, iki ifade, legend, açıklama
│   ├── editorial.json         # editorial metinleri: eyebrow, bölüm notları, stack, kanal etiketleri
│   ├── contact.json           # 6 doğrudan kanal + yayınlar bağlantısı
│   └── ui.json                # üç tasarımın paylaştığı denetim/aria etiketleri
├── css/
│   ├── base.css               # reset · tema mekanizması · tipografi · odak halkaları · 55 @font-face
│   ├── terminal.css           # tasarım 1 (+ yatay ekran ve baskı media sorguları)
│   ├── blueprint.css          # tasarım 2 (koordinat çerçevesi, ölçek çubuğu, çubuk, baskı)
│   ├── editorial.css          # tasarım 3: okuma düzeni, formül bloğu, iletişim kartları
│   └── 404.css                # her zaman koyu retro pencere
├── js/
│   ├── i18n.js                # dil · tema · içerik yükleme · metin baskısı (tasarım bilmez)
│   ├── fonts.js               # 29 ailelik seçici, tercih tasarıma göre saklanır
│   ├── terminal.js            # tasarım 1: açılış logları, manifesto + formül bloğu
│   ├── blueprint.js           # tasarım 2: yalnızca ölçü yılı (gerisi JSON'dan)
│   └── editorial.js           # tasarım 3: manifesto + formül + epigraf, stack ve iletişim kartları
├── fonts/                     # 55 self-hosted woff2 dosyası (4.3 MB)
│   └── LICENSES.md            # font başına lisans, telif ve kaynak bağlantısı + OFL-1.1 / MIT tam metni
├── images/                    # favicon.png · favicon.svg · og-image.png
├── test/                      # bağımlılıksız runner + yedi kapsam (bkz. test/README.md)
│   ├── run.mjs                # tek runner: --only, --list, --strict, --verbose
│   ├── *.sh                   # her kapsam için bir sarmalayıcı; regression.sh hepsini çalıştırır
│   ├── RESPONSIVE.md          # 55 çözünürlüklü matris ve koruduğu kurallar
│   └── lib/                   # harness, site/dom/server/browser yardımcıları + suites/
├── scripts/                   # yerel yardımcılar — ekran görüntüsü + statik kontroller
│   ├── capture-screenshots.mjs # tam sayfa görüntüler → screenshots/ (gitignore, asla push edilmez)
│   ├── lint.sh                # node --check + üç statik kontrol
│   ├── minify.sh              # ham / sıkıştırılmış / gzip raporu (+ --out; depo değişmez)
│   └── checks/                # check-sast · check-links · check-naming
└── .gitignore                 # yalnızca yerel yollar: DOMAINS.md, screenshots/
```

130 izlenen dosya: ≈3 140 satır HTML/CSS/JS, 323 satır içerik JSON'u, 55 font dosyası, bağımlılıksız test takımı, artı bu README ve Türkçe ikizi.

---

<a id="yerel-gelistirme"></a>

## 🚀 Yerel geliştirme

```bash
git clone https://github.com/mahirfatih/mahirfatih.github.io.git
cd mahirfatih.github.io
python3 -m http.server 8000
# → http://localhost:8000
```

Herhangi bir statik sunucu olur (`npx serve`, `php -S`, nginx…). Sunucu deposun kökünden çalışsın — sayfalar varlıkları **kök-kesin yollarla** çağırır (`/css/…`, `/js/…`, `/fonts/…`), bu yüzden `index.html`'i `file://` üzerinden açmak içerik ve fontları yüklemez.

Kurulacak, derlenecek, paketlenecek hiçbir şey yok. Gereksinim: bir tarayıcı ve bir statik dosya sunucusu.

---

<a id="nasil-calisir"></a>

## ⚙️ Nasıl çalışıyor

<a id="icerik-calisma-aninda"></a>

### 🧩 Çalışma anında içerik

SPA ihtiyacı olan JSON'u `content/`'ten çeker ve `i18n.js` üzerinden basar. Metni orada düzenleyin — HTML'de kullanıcının göreceği metin (yedekler dışında) sabit yazılmaz.

Formül bloğu bu kuralı bozan örnekti: metni `terminal.js` içine ve `content/blueprint.json`'a kopyalanmıştı. Artık tek yerde, `content/formula.json` içinde duruyor; her tasarım kendi markup'ını koruyor, metni oradan okuyor.

<a id="tek-kaynak"></a>

### 📍 Nerede ne yazılır? (tek kaynak)

| Görünen öğe | Dosya / anahtar | Not |
| :--- | :--- | :--- |
| Ad, kimlik satırı | `content/profile.json` → `name`, `identity` | TR/EN |
| Sürüm rozeti (`v5.8.0-beta.1`) | `content/profile.json` → `version` | `index.html` yedeği yalnızca `v…`; sürümü JSON'dan değiştir |
| Kod adı (`STILL BUILDING`) | `content/terminal.json` → `statusRight` | TR/EN |
| Durum çubuğu sol metin | `content/terminal.json` → `statusLeft` | Küçük HTML yedeği var |
| Manifesto rev tarihi | `content/profile.json` → `meta.rev` | Tek değer, dil-bağımsız; içerik metinleri `{REV}` taşır ve i18n.js onu yerine koyar (`terminal.manifestoVersion`, `blueprint.sheetLine` / `heroNote`, `editorial.manifestoNote`). Manifesto düzenlendikten sonra güncelle |
| Açılış logları | `content/terminal.json` → `logs[]` | `{NOW}` = ay, `{WORK_YEARS}` / `{CODE_YEARS}` = `profile.json` başlangıç yıllarından otomatik |
| Alıntı | `content/terminal.json` → `quote` | TR/EN |
| Manifesto paragrafları | `content/manifesto.json` → `tr[]` / `en[]` | Sınırlı `<strong>` / `<em>` kullanılabilir |
| Temel ilke formülü | `content/formula.json` → `tagClosed`, `tagOpen`, `sub`, `summary`, `simple`, `extended`, `step`, `legend.*`, `explain` | Üç panel için tek dosya: `terminal.js` markup'ı kurar, blueprint paneli `data-i18n="formula.*"` ile basar, `editorial.js` okuma sürümünü çizer |
| Blueprint antet / ölçek notu | `content/blueprint.json` → `sheetLine`, `heroNote` | `index.html` içindeki blueprint panelindeki statik yedekler de aynı olmalı |
| Blueprint eksen bitiş yılı | otomatik — `js/blueprint.js` (`blueprint-dimension-end-year`) | Elle yazılmaz |
| Blueprint / editorial ilk fontu | `js/fonts.js` + SPA erken yükleme | Varsayılan Plex Sans, `font:blueprint` / `font:editorial` |
| İletişim / yayınlar | `content/contact.json` | TR/EN |
| Denetim ve aria etiketleri | `content/ui.json` | Üç tasarımın paylaştığı metinler |
| `sitemap.xml` `lastmod` | `sitemap.xml` | Elle güncellenir |

<a id="depolama-anahtarlari"></a>

### 🔑 Depolama anahtarları

Hepsi isimlendirilmiş, hepsi `localStorage`:

| Anahtar | Değerler | Sahibi |
| :--- | :--- | :--- |
| `lang` | `tr` · `en` | `i18n.js` |
| `theme` | `light` · `dark` | `i18n.js` |
| `font:terminal` | 29 aile kimliğinden biri | `fonts.js` |
| `font:blueprint` | 29 aile kimliğinden biri | `fonts.js` |
| `font:editorial` | 29 aile kimliğinden biri | `fonts.js` |
| `activeTab` | `terminal` · `blueprint` · `editorial` | `index.html` içindeki SPA değiştirici |

`fonts.js` anahtarını `<html>`'deki `data-design` özniteliğinden üretir; üç panelin bu yüzden farklı fontları hatırlaması budur. `activeTab` yeni ziyarette son tasarımı geri getirir. 404 sayfası terminalin stilini paylaşır ama font seçicisini yüklemez.

### 🧱 Sorumluluk ayrımı

`i18n.js` = dil, tema, içerik, baskı. `fonts.js` = aile listesi ve `data-font`. `terminal.js` / `blueprint.js` / `editorial.js` = yalnızca kendi paneline özgü olan. Sekmeleri ve hash'leri `index.html` içindeki değiştirici yönetir. Hiçbiri birbirini içe aktarmaz.

---

<a id="yayin"></a>

## 🌐 Yayın

`main`'e push etmek yayındır — GitHub Pages depoyu statik dosya olarak yayınlar (workflow dosyası yok, `.nojekyll` sayesinde Jekyll yok) ve `CNAME` kaydı altında `mahirfatih.com` adresinden sunar.

```bash
git checkout main
git add .
git commit -m "content/terminal.json içindeki metni güncelle"
git push origin main      # → https://mahirfatih.com'da canlı
```

<a id="surum-gecmisi"></a>

### 🏷️ Sürüm geçmişi

Etiketli sürümler [GitHub Releases](https://github.com/mahirfatih/mahirfatih.github.io/releases) içinde; `main` üzerindeki yayınlanmamış işler de burada listelenir:

| Etiket | Commit | Anlamı |
| :--- | :--- | :--- |
| [`v1.0.0`](https://github.com/mahirfatih/mahirfatih.github.io/releases) | `1b601db` | Yeniden yapılandırma öncesi: tek dosyalık terminal tasarımı |
| [`v2.0.0`](https://github.com/mahirfatih/mahirfatih.github.io/releases/tag/v2.0.0) | `d2d3795` | İki tasarım, ortak JSON içerik, 26 self-hosted font |
| [`v2.0.1`](https://github.com/mahirfatih/mahirfatih.github.io/releases/tag/v2.0.1) | `3eb0a31` | Çalışma anında yıl/ay token'ları, manifesto revizyonu, blueprint'te Plex Sans varsayılanı |
| [`v2.1.0`](https://github.com/mahirfatih/mahirfatih.github.io/releases/tag/v2.1.0) | `d9820ad` | Üçüncü editorial tasarımıyla sekmeli SPA, ikonlu terminal denetimleri ve 50 çözünürlüklü duyarlı test matrisi |
| [`main` (yayınlanmadı)](https://github.com/mahirfatih/mahirfatih.github.io/commits/main) | `HEAD` | Sticky katman ve üst çubuk altındaki çizgiler kaldırıldı, sekme etiketleri sabitlendi, altı görsel referans, Tiny5 piksel fontu ve Latin Extended çizim kapısı |

---

<a id="kalite-kontrolleri"></a>

## ✅ Kalite kontrolleri

- **Duyarlı:** üç tasarım ve `404.html`, 55 çözünürlükte doğrulandı — dikey/yatay telefon, tablet, 4K'ya kadar masaüstü ve her CSS kırılma noktasının iki yanı. Hiçbir boyutta yatay taşma yok; mobil dokunma hedefleri en az 24×24 ve üç sekme yana kaymadan genişliği eşit paylaşır — bkz. **[test/RESPONSIVE.md](./test/RESPONSIVE.md)**.
- **Konsol:** hiçbir sayfada hata veya uyarı yok.
- **Ağ:** üçüncü taraf istek sıfır; fontlar, görseller ve içerik hep bu kökenden.
- **Bağlantılar:** üretimde `robots.txt`, `sitemap.xml`, `og-image` ve tüm font yolları HTTP 200 döner.
- **İçerik anahtarları:** iki sayfadaki her `data-i18n` anahtarı TR ve EN'de çözülüyor — boş ya da sahipsiz metin yok.
- **Statik kontroller:** `./scripts/lint.sh` her izlenen betiği ayrıştırır ve üç build'siz kontrol çalıştırır — gömülü sır, dinamik kod veya üçüncü taraf alt kaynak yok; iki README'de de kırık göreli bağlantı ya da `#fragment` yok; her betik, stil ve JSON dosyası kebab-case.

<a id="testler"></a>

### 🧪 Test takımı

`node test/run.mjs` yedi kapsamı sırayla çalıştırır — **smoke, sanity, unit, ui, integration, e2e, regression** — önce ucuz olanlar. Build adımı ya da devDependency yok: runner düz Node, bir DOM taslağı ve `http.server` kullanır; yalnızca `e2e` gerçek tarayıcı sürer (Playwright + makinedeki Chrome). `test/regression.sh` yayın kapısıdır: hepsini `--strict` ile çalıştırır, yani atlanan bir tarayıcı kapsamı başarısız sayılır.

| Kapsam | Kapı | Kapsadığı |
| :--- | :--- | :--- |
| Smoke / Sanity | her değişiklik | dosyalar, JSON, JS sözdizimi, HTTP; TR/EN şekli ve her `data-i18n` anahtarı |
| Unit / UI | her değişiklik | sentetik girdiyle render fonksiyonları ve anahtarlar; markup, adlar, id'ler, meta |
| Integration | her değişiklik | gerçek içerik `i18n.js` üzerinden + üç panel; tek formül metni, üç markup |
| E2E | yayın öncesi | gerçek Chrome yolculukları, temiz konsol/ağ, 55 çözünürlük × 4 görünüm, mobil dokunma hedefleri, sayfayla kayan eşit genişlikli sekme çubuğu, üst çubukların altında çizgi veya sticky katman olmaması, öğe bazlı kırpılma denetimi ve altı görsel referans |
| Regression | yayın öncesi | tekrar kopyalanan metin yok, doğru döküman sayıları, herkese açık yüzeyler |

Tek kapsam için `node test/run.mjs --only e2e`; tüm sözleşme için **[test/README.md](./test/README.md)**.

---

<a id="dokumantasyon"></a>

## 📚 Dokümantasyon

- **[`fonts/LICENSES.md`](./fonts/LICENSES.md)** — font sicili: 27 satır, lisans + telif + kaynak bağlantısı, artı SIL OFL 1.1 ve MIT/Bitstream Vera tam metinleri.
- **[`test/README.md`](./test/README.md)** — yedi test kapsamı, nasıl çalıştırılacağı ve her birinin neyi kanıtladığı.
- **[`test/RESPONSIVE.md`](./test/RESPONSIVE.md)** — cihaz/kırılma noktası çözünürlük matrisi ve koruduğu kurallar.
- **[`scripts/README.md`](./scripts/README.md)** — ekran görüntüsü üretimi, üç statik kontrol, `lint.sh` ve `minify.sh`.

---

<a id="lisans"></a>

## 📜 Lisans

Font varlıkları [`fonts/LICENSES.md`](./fonts/LICENSES.md) içinde listelenen lisanslara göre dağıtılır — **SIL OFL 1.1** ve **MIT / Bitstream Vera** — üst projelerin telif bildirimleri korunarak.

---

**English:** [README.md](./README.md)
