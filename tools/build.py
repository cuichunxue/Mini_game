#!/usr/bin/env python3
"""公開前に1回動かす。  python3 tools/build.py [--bump] [--font DelaGothicOne-Regular.ttf]

- versions.js を作り直す: ゲームと画像ごとの中身の印（ハッシュ）。中身が変わったゲームだけ、
  遊ぶ人の端末で読み直しになる（ほかの104本はキャッシュが生きたまま）
- 著作権表示の無いゲームの index.html に、表示を書き足す（利用条件は LICENSE）
- --bump : games.js の GAMES_VERSION を1つ上げ、index.html の ?v= をそろえる
- --font : 見出し用フォントを、サイトで使う文字だけに切り出し直す（fonttools と brotli が必要）
           新しい漢字をひとことや見出しに使ったときに。無い文字は端末の標準フォントで出る
"""
import hashlib, json, pathlib, re, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent
h = lambda b: hashlib.sha256(b).hexdigest()[:8]
games = (R / "games.js").read_text("utf8")

if "--bump" in sys.argv:
    v = int(re.search(r'GAMES_VERSION = "(\d+)"', games)[1])
    games = games.replace(f'GAMES_VERSION = "{v}"', f'GAMES_VERSION = "{v + 1}"')
    (R / "games.js").write_text(games, "utf8")
V = re.search(r'GAMES_VERSION = "(\d+)"', games)[1]
for f in ("index.html", "portal.css"):  # 見出しフォントの URL は portal.css の中
    p = R / f; p.write_text(re.sub(r"\?v=\d+", f"?v={V}", p.read_text("utf8")), "utf8")

NOTICE = """
<!-- (c) 2026 Sai. All rights reserved. 無断での複製・改変・再配布・転載・販売を禁じます（同梱の第三者素材を除く）。
     No copying, modification, redistribution or sale without permission. https://cuichunxue.github.io/Mini_game/terms.html -->
<meta name="copyright" content="(c) 2026 Sai. All rights reserved.">
<link rel="license" href="https://cuichunxue.github.io/Mini_game/terms.html">"""
for p in sorted((R / "games").glob("*/index.html")):
    b = p.read_bytes()
    if b'<meta name="copyright"' in b[:4000]: continue
    m = re.search(rb"<meta charset=[^>]*>", b[:4000], re.I)  # 文字コードの指定より後に置く
    if not m: print("著作権表示を入れられない:", p); continue
    p.write_bytes(b[:m.end()] + NOTICE.encode() + b[m.end():])

shared = b"".join(f.read_bytes() for f in sorted((R / "games/shared").rglob("*")) if f.is_file())
ver, missing = {}, []
for gid, path in re.findall(r'^    id: "([^"]+)".*?^    path: "([^"]+)"', games, re.M | re.S):
    d = (R / path).parent
    files = [f for f in sorted(d.rglob("*")) if f.is_file()]
    if not files: missing.append(path); continue
    data = b"".join(f.relative_to(d).as_posix().encode() + f.read_bytes() for f in files)
    if b"../shared/" in data: data += shared
    t = R / f"thumbs/{gid}.webp"
    if not t.exists(): missing.append(f"thumbs/{gid}.webp")
    ver[gid] = [h(data), h(t.read_bytes()) if t.exists() else V]
(R / "versions.js").write_text("/* tools/build.py が作る。手で直さない。 id: [ゲーム, 画像] */\nwindow.VERSIONS = " + json.dumps(ver, separators=(",", ":")) + ";\n", "utf8")

if "--font" in sys.argv:
    src = sys.argv[sys.argv.index("--font") + 1]
    # 見出しに出るのは、題名・ひとこと（catalog.js の3番目）・portal.js の画面の文字だけ
    text = "".join(re.findall(r'^    title: "([^"]+)"', games, re.M)) + "".join(re.findall(r'^"[^"]+":\["\w+","\w*","([^"]*)"', (R / "catalog.js").read_text("utf8"), re.M))
    js = (R / "portal.js").read_text("utf8") + (R / "index.html").read_text("utf8")
    text += "".join("".join(x) for x in re.findall(r'<h[1-4][^>]*>(.*?)</h[1-4]>|sec\("([^"]+)"', js)) + "済号外年月日連続本"
    chars = "".join(sorted({c for c in text if ord(c) >= 32} | {chr(c) for c in [*range(32, 127), *range(0x3041, 0x3097), *range(0x30A1, 0x30FD)]}))
    subprocess.run([sys.executable, "-m", "fontTools.subset", src, "--text=" + chars, "--flavor=woff2", "--layout-features=kern,palt", f"--output-file={R / 'fonts/dela.woff2'}"], check=True)
    print("font", (R / "fonts/dela.woff2").stat().st_size // 1024, "KB", len(chars), "chars")
print("v" + V, len(ver), "games", "missing:", missing or "none")
