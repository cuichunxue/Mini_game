#!/usr/bin/env python3
"""GUN KING シリーズの4本をそろえる。  python3 tools/guns.py

元は games/happiness-gun-king/index.html の1つだけ。直すときはそれを直して、これを動かす。
love-gun-king / dance-gun-king / phone-break-king は、題名と ONLY（遊ぶ銃）だけを変えた写し。
"""
import pathlib
G = pathlib.Path(__file__).resolve().parent.parent / "games"
src = (G / "happiness-gun-king/index.html").read_text("utf8")
for gid, only, title in [("love-gun-king", "love", "LOVE GUN KING"), ("dance-gun-king", "dance", "DANCE GUN KING"), ("phone-break-king", "phone", "PHONE BREAK KING")]:
    s = src
    for a, b in [("<title>HAPPINESS GUN KING</title>", f"<title>{title}</title>"), ("const ONLY='happy';", f"const ONLY='{only}';"),
                 ("/* ===== HAPPINESS GUN KING", f"/* ===== {title}（tools/guns.py が作る。手で直さない） / HAPPINESS GUN KING")]:
        assert s.count(a) == 1, a
        s = s.replace(a, b)
    d = G / gid; d.mkdir(exist_ok=True)
    (d / "index.html").write_text(s, "utf8")
    print(gid)
