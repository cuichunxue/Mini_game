#!/usr/bin/env python3
"""「部屋が大惨事」シリーズの3本を作る。  python3 tools/daisanji.py

元は tools/daisanji/ の ka.html（蚊） card.html（トランプ） dart.html（吹き矢）と、共通の kit.html
（記録・夜えらび・図鑑・ひと休み・音楽）。直すときはそちらを直して、これを動かす。games/ の3本は手で直さない。
"""
import pathlib
R = pathlib.Path(__file__).resolve().parent.parent
D = R / "tools/daisanji"
kit = (D / "kit.html").read_text("utf8")
for src, gid in [("ka", "mosquito-room"), ("card", "card-slash-king"), ("dart", "blow-dart-king")]:
    s = (D / f"{src}.html").read_text("utf8")
    for a, b in [("<!--HEAD-->", f'<!-- tools/daisanji.py が作る。手で直さない --><script>window.__GID="{src}";window.__HUB="https://cuichunxue.github.io/Mini_game/#/play/{gid}";</script>'), ("<!--KIT-->", kit)]:
        assert s.count(a) == 1, a
        s = s.replace(a, b)
    d = R / "games" / gid; d.mkdir(exist_ok=True)
    (d / "index.html").write_text(s, "utf8")
    print(gid)
