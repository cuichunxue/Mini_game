# 第三者の素材

次の素材には、`LICENSE` ではなく、それぞれのライセンスが適用されます。

## Three.js（MIT License）

https://github.com/mrdoob/three.js

- `games/shared/three.min.js`（r128）
- `games/drift-parking-king/three.min.js`、`games/ski-drift-king/three.min.js`、`games/tokyo-highway-king/three.min.js`（TOKYO HIGHWAY KING 2・3、TOKYO POLICE CHASE KING 2、ROAD RAGE KING、BACK STREET KING も同じファイルを使用）、`games/tokyo-police-chase-king/three.min.js`（AUTOBAHN KING も同じファイルを使用）、`games/kangaroo-fight-king/three.min.js`（r149）
- `games/sky-pedal/js/vendor/three.min.js`、`games/sky-pedal/js/vendor/three-extras.js`（r147）
- `games/rugby-king/index.html` に埋め込んだもの
- `games/kakizome-king/play.js` にまとめたもの（r180。ライセンス本文は `games/kakizome-king/three-license.txt`）
- `games/sneeze-king/vendor/` の `three.module.min.js`、`three.core.min.js`、`GLTFLoader.js`、`BufferGeometryUtils.js`（r180）。`three.module.min.js` と `three.core.min.js` は AMBER KING も同じファイルを使用

```
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## フォント（SIL Open Font License 1.1）

ライセンスの本文は `fonts/OFL.txt` にあります。

| フォント | 著作権表示 | 使っている場所 |
|---|---|---|
| Dela Gothic One | Copyright 2020 The Dela Gothic Project Authors (https://github.com/syakuzen/DelaGothic) | `fonts/dela.woff2` |
| Barlow、Barlow Condensed | Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow) | `games/shuriken-king/`、`games/snow-drift-king/`、`games/scooter-luge-king/` |
| Yuji Syuku | Copyright 2021 The Yuji Project Authors (https://github.com/Kinutafontfactory/Yuji) | `games/shuriken-king/` |
| Archivo Black | Copyright 2017 The Archivo Black Project Authors (https://github.com/Omnibus-Type/ArchivoBlack) | `games/snow-drift-king/` |
| Anton | Copyright 2020 The Anton Project Authors (https://github.com/googlefonts/AntonFont.git) | `games/rugby-king/` |
| Noto Sans CJK JP | Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source' | `games/word-fight-king/glyphs.js`（文字の輪郭を立体の形に変換したもの） |
| Montserrat | Copyright 2024 The Montserrat.Git Project Authors (https://github.com/JulietaUla/Montserrat.git) | `games/nova-strike/sport.woff`（ライセンス本文は `games/nova-strike/OFL.txt`） |
| Bangers | Copyright 2010 The Bangers Project Authors (https://github.com/googlefonts/bangers) | `games/sneeze-king/vendor/`（ライセンス本文も同梱） |
| Lilita One | Copyright (c) 2011 Juan Montoreano (juan@remolacha.biz), with Reserved Font Names "Lilita One" | `games/sneeze-king/vendor/`（ライセンス本文も同梱） |
| Yuji Boku | Copyright 2021 The Yuji Project Authors (https://github.com/Kinutafontfactory/Yuji) | `games/kakizome-king/files/`（ライセンス本文は `games/kakizome-king/font-license.txt`） |

このほか、一部のゲームは Google Fonts のフォントを読み込んでいます（ファイルはこのリポジトリに含みません）。

## Rapier（Apache License 2.0）

https://github.com/dimforge/rapier.js

- `games/sneeze-king/vendor/rapier.js`: ライセンスの本文は `games/sneeze-king/vendor/rapier-LICENSE.txt` にあります。

## KanjiVG（CC BY-SA 3.0）

https://kanjivg.tagaini.net/

- `games/kakizome-king/play.js` の漢字の筆順データ（福・金・愛・夢・勝・縁）: KanjiVG © Ulrich Apel。抽出して拡大しています。このデータは CC BY-SA 3.0 で、本文は `games/kakizome-king/kanjivg-license.txt` にあります。

## MakeHuman（CC0）

- `games/long-curve-king/keeper.glb`、`games/long-curve-king/kicker.glb`: 体の形は MakeHuman のベースメッシュ（CC0）を元にしています。
- `games/tokyo-police-chase-king/bike-model.js`: ライダーの体の形は MakeHuman のベースメッシュ（CC0）を元にしています。

## HTS Voice "Mei"（CC BY 3.0）

- `games/tokyo-police-chase-king/voice.mp3`: 無線の声は、[HTS Voice "Mei"](https://www.mmdagent.jp/) で合成し、無線らしい音に加工しています。
- `games/autobahn-king/voice.mp3`: ナビの声も、同じ HTS Voice "Mei" で合成しています。
- `games/tokyo-police-chase-king-2/voice.mp3`: 無線の声も、同じ HTS Voice "Mei" で合成し、無線らしい音に加工しています。
- `games/kangaroo-fight-king/voice.mp3`: 実況の声も、同じ HTS Voice "Mei" で合成し、会場の放送らしく加工しています。
- `games/janken-fight-king/voice.mp3`: じゃんけんの掛け声も、同じ HTS Voice "Mei" で合成し、力強く加工しています。
- Copyright (c) 2009-2013 Nagoya Institute of Technology, Department of Computer Science / MMDAgent Project Team
- ライセンス: [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/)

## Natural Earth（パブリックドメイン）

- `games/tokyo-sky-king/earth/`: 国境と海岸線は [Natural Earth](https://www.naturalearthdata.com/)（1:50m）のデータを、[world-atlas](https://github.com/topojson/world-atlas) 経由で使って描いています。
