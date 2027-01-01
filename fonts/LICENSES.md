# Font licenses

The web fonts in this directory are **self-hosted** — the site makes no
third-party font requests. Each was taken from its upstream project and
re-encoded to `woff2`, subset to Latin + Latin Extended (enough for Turkish
and the symbols the site uses). Subsetting and format conversion are the only
modifications. Upstream links point to the project source.

If a face is ever missing, the browser falls back to the system monospace
stack declared in `css/base.css`.

**Every face ships the Turkish additions of Latin Extended-A** — `Ç Ğ İ Ö Ş Ü`
and their lowercase forms, plus `ı`. A face that only covers the Latin subset
is not allowed in this directory: it would fall back per glyph and mix two
typefaces inside one word. The `e2e` scope renders the twelve letters and fails
when one of them resolves to the system font.

## Summary

| Font | Files | License | Copyright / Reserved Font Name |
|------|-------|---------|--------------------------------|
| JetBrains Mono | `jetbrains-latin.woff2` · `jetbrains-latin-ext.woff2` | [OFL-1.1](https://github.com/JetBrains/JetBrainsMono) | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) |
| Cousine | `cousine-regular.woff2` · `cousine-bold.woff2` | [OFL-1.1](https://github.com/google/fonts/tree/main/ofl/cousine) | Copyright 2026 The Cousine Project Authors (https://github.com/googlefonts/cousine) |
| Cascadia Code | `cascadia-regular.woff2` · `cascadia-bold.woff2` | [OFL-1.1](https://github.com/microsoft/cascadia-code) | Copyright (c) 2019 - Present, Microsoft Corporation, with Reserved Font Name Cascadia Code. |
| Fira Code | `firacode-regular.woff2` · `firacode-bold.woff2` | [OFL-1.1](https://github.com/tonsky/FiraCode) | Copyright (c) 2014, The Fira Code Project Authors (https://github.com/tonsky/FiraCode) |
| Hack | `hack-regular.woff2` · `hack-bold.woff2` | [MIT + Bitstream Vera](https://github.com/source-foundry/Hack) | The work in the Hack project is Copyright 2018 Source Foundry Authors and licensed under the MIT License The work in the DejaVu project was committed to the public domain. Bitstream Vera Sans Mono Copyright 2003 Bitstream Inc. and licensed under the Bitstream Vera License with Reserved Font Names "Bitstream" and "Vera" |
| Victor Mono | `victor-regular.woff2` · `victor-bold.woff2` | [OFL-1.1](https://github.com/rubjo/victor-mono) | Copyright (c) 2021, Rune Bjørnerås (https://github.com/rubjo) |
| IBM Plex Mono | `plex-regular.woff2` · `plex-bold.woff2` | [OFL-1.1](https://github.com/IBM/plex) | Copyright © 2017 IBM Corp. with Reserved Font Name "Plex" |
| Inconsolata | `inconsolata-regular.woff2` · `inconsolata-bold.woff2` | [OFL-1.1](https://github.com/googlefonts/Inconsolata) | Copyright 2006 The Inconsolata Project Authors (https://github.com/cyrealtype/Inconsolata) |
| Maple Mono | `maple-regular.woff2` · `maple-bold.woff2` | [OFL-1.1](https://github.com/subframe7536/maple-font) | Copyright (c) 2022, subframe7536 (https://github.com/subframe7536), with Reserved Font Name Maple Mono. |
| Geist Mono | `geist-regular.woff2` · `geist-bold.woff2` | [OFL-1.1](https://github.com/vercel/geist-font) | Copyright (c) 2023 Vercel, in collaboration with basement.studio |
| Departure Mono | `departure-regular.woff2` | [MIT](https://github.com/rektdeckard/departure-mono) | Copyright (c) 2024 Helena Zhang & Tobias Fried |
| Tiny5 | `tiny5-regular.woff2` | [OFL-1.1](https://github.com/google/fonts/tree/main/ofl/tiny5) | Copyright 2022-2024 The Tiny5 Project Authors (https://github.com/Gissio/font_tiny5) |
| Monaspace (Argon) | `monaspace-regular.woff2` · `monaspace-bold.woff2` | [OFL-1.1](https://github.com/githubnext/monaspace) | Copyright (c) 2023, GitHub https://github.com/githubnext/monaspace with Reserved Font Name "Monaspace", including subfamilies: "Argon", "Neon", "Xenon", "Radon", and "Krypton" |
| Commit Mono | `commit-regular.woff2` · `commit-bold.woff2` | [MIT](https://github.com/eigilnikolajsen/commit-mono) | Copyright (c) 2023 Eigil Nikolajsen |
| Source Code Pro | `sourcecode-regular.woff2` · `sourcecode-bold.woff2` | [OFL-1.1](https://github.com/adobe-fonts/source-code-pro) | Copyright 2010-2020 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'. All Rights Reserved. Source is a trademark of Adobe in the United States and/or other countries. |
| Martian Mono | `martian-regular.woff2` · `martian-bold.woff2` | [OFL-1.1](https://github.com/google/fonts/tree/main/ofl/martianmono) | Copyright 2021 The Martian Mono Project Authors (https://github.com/evilmartians/mono) |
| Space Mono | `space-regular.woff2` · `space-bold.woff2` | [OFL-1.1](https://github.com/google/fonts/tree/main/ofl/spacemono) | Copyright 2016 The Space Mono Project Authors (https://github.com/googlefonts/spacemono) |
| Atkinson Hyperlegible Mono | `atkinson-regular.woff2` · `atkinson-bold.woff2` | [OFL-1.1](https://github.com/googlefonts/atkinson-hyperlegible) | Copyright 2020 Braille Institute of America, Inc. |
| Intel One Mono | `intelone-regular.woff2` · `intelone-bold.woff2` | [OFL-1.1](https://github.com/intel/intel-one-mono) | Copyright 2023-2026 The Intel One Mono Project Authors (https://github.com/intel/intel-one-mono), with Reserved Font Name 'Intel' |
| Overpass Mono | `overpass-regular.woff2` · `overpass-bold.woff2` | [OFL-1.1](https://github.com/RedHatBrand/Overpass) | Copyright 2021 The Overpass Project Authors (https://github.com/RedHatOfficial/Overpass) |
| Fragment Mono | `fragment-regular.woff2` | [OFL-1.1](https://github.com/weiweihuanghuang/fragment-mono) | Copyright 2024 The Fragment-Mono Project Authors (https://github.com/weiweihuanghuang/fragment-mono) |
| Azeret Mono | `azeret-regular.woff2` · `azeret-bold.woff2` | [OFL-1.1](https://github.com/displaay/Azeret) | Copyright 2021 The Azeret Project Authors (https://github.com/displaay/azeret) |
| Recursive (Mono) | `recursive-regular.woff2` · `recursive-bold.woff2` | [OFL-1.1](https://github.com/ArrowType/recursive) | Copyright 2020 The Recursive Project Authors (https://github.com/arrowtype/recursive) |
| Spline Sans Mono | `spline-regular.woff2` · `spline-bold.woff2` | [OFL-1.1](https://github.com/SorkinType/SplineSansMono) | Copyright 2022 The Spline Sans Mono Project Authors (https://github.com/SorkinType/SplineSansMono) |
| Noto Sans Mono | `notomono-regular.woff2` · `notomono-bold.woff2` | [OFL-1.1](https://github.com/notofonts/latin-greek-cyrillic) | Copyright 2022 The Noto Project Authors (https://github.com/notofonts/latin-greek-cyrillic) |
| OpenMono | `openmono-regular.woff2` · `openmono-bold.woff2` | [OFL-1.1](https://github.com/anomalyco/openmono) | Copyright (c) 2015-2026, Renzhi Li (aka. Belleve Invis, belleve@typeof.net); Copyright (c) 2025, Ahmed Hatem; Copyright (c) 2026, Anomaly |
| OpenMono Nerd | `openmononerd-regular.woff2` · `openmononerd-bold.woff2` | [OFL-1.1](https://github.com/anomalyco/openmono) | Copyright (c) 2015-2026, Renzhi Li (aka. Belleve Invis, belleve@typeof.net); Copyright (c) 2025, Ahmed Hatem; Copyright (c) 2026, Anomaly |
| IBM Plex Sans | `plexsans-latin.woff2` · `plexsans-latin-ext.woff2` | [OFL-1.1](https://github.com/IBM/plex) | Copyright © 2017 IBM Corp. with Reserved Font Name "Plex" |
| IBM Plex Sans Condensed | `plexcond-latin.woff2` · `plexcond-latin-ext.woff2` | [OFL-1.1](https://github.com/IBM/plex) | Copyright © 2017 IBM Corp. with Reserved Font Name "Plex" |

## SIL Open Font License 1.1

Applies to every font marked **OFL-1.1** above, each with its own copyright
notice and any Reserved Font Name given in the table.

```text
This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
https://openfontlicense.org


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

## MIT License

Applies to **Departure Mono**, **Commit Mono**, and the Source Foundry portion
of **Hack**; the copyright holders are listed in the table above.

```text
MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Hack — additional notice

Hack is distributed under the MIT License and also includes work from the
DejaVu and Bitstream Vera projects. Its full upstream notice:

```text
The work in the Hack project is Copyright 2018 Source Foundry Authors and licensed under the MIT License

The work in the DejaVu project was committed to the public domain.

Bitstream Vera Sans Mono Copyright 2003 Bitstream Inc. and licensed under the Bitstream Vera License with Reserved Font Names "Bitstream" and "Vera"

### MIT License

Copyright (c) 2018 Source Foundry Authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### BITSTREAM VERA LICENSE

Copyright (c) 2003 by Bitstream, Inc. All Rights Reserved. Bitstream Vera is a trademark of Bitstream, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy of the fonts accompanying this license ("Fonts") and associated documentation files (the "Font Software"), to reproduce and distribute the Font Software, including without limitation the rights to use, copy, merge, publish, distribute, and/or sell copies of the Font Software, and to permit persons to whom the Font Software is furnished to do so, subject to the following conditions:

The above copyright and trademark notices and this permission notice shall be included in all copies of one or more of the Font Software typefaces.

The Font Software may be modified, altered, or added to, and in particular the designs of glyphs or characters in the Fonts may be modified and additional glyphs or characters may be added to the Fonts, only if the fonts are renamed to names not containing either the words "Bitstream" or the word "Vera".

This License becomes null and void to the extent applicable to Fonts or Font Software that has been modified and is distributed under the "Bitstream Vera" names.

The Font Software may be sold as part of a larger software package but no copy of one or more of the Font Software typefaces may be sold by itself.

THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL BITSTREAM OR THE GNOME FOUNDATION BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.

Except as contained in this notice, the names of Gnome, the Gnome Foundation, and Bitstream Inc., shall not be used in advertising or otherwise to promote the sale, use or other dealings in this Font Software without prior written authorization from the Gnome Foundation or Bitstream Inc., respectively. For further information, contact: fonts at gnome dot org.
```
