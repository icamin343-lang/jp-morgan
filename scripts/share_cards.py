#!/usr/bin/env python3
"""상품 링크를 보낼 때 나오는 그림(1200×630)을 상품마다 그린다. 결과: site/og/p/<번호>.png

그림에 넣을 글은 src/build.py 가 만든 site/og-cards.json 을 그대로 쓴다. 상품 사진은 쓰지 않는다.
그림은 저장소에 넣지 않고(.gitignore) 배포 직전에 만든다. 필요한 것: pip install pillow==12.0.0
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "og" / "p"
FONT = ROOT / "src" / "og" / "font"
W, H, X = 1200, 630, 72
BG, WHITE, RED, HOT, GRAY = "#0B0B0B", "#FFFFFF", "#E50914", "#FF4D4D", "#C9C9CE"


def font(bold: bool, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT / f"Pretendard-{'ExtraBold' if bold else 'SemiBold'}.otf"), size)


def wrap(text: str, f: ImageFont.FreeTypeFont, width: int) -> list[str]:
    """낱말 중간에서는 줄을 바꾸지 않는다."""
    lines: list[str] = []
    for word in text.split():
        if lines and f.getlength(f"{lines[-1]} {word}") <= width:
            lines[-1] += f" {word}"
        else:
            lines.append(word)
    return lines


def fit(text: str, bold: bool, size: int, low: int, width: int, rows: int = 1):
    """정한 줄 수에 들어갈 때까지 글자를 줄이고, 그래도 길면 끝을 줄임표로 자른다."""
    for s in range(size, low - 1, -2):
        f = font(bold, s)
        lines = wrap(text, f, width)
        if len(lines) <= rows and all(f.getlength(x) <= width for x in lines):
            return f, lines
    lines = lines[:rows]
    while f.getlength(lines[-1] + "…") > width:
        lines[-1] = lines[-1][:-1].rstrip()
    lines[-1] += "…"
    return f, lines


def draw_card(card: dict, emblem: Image.Image) -> Image.Image:
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    im.paste(emblem, (W - X - emblem.width, 56), emblem)
    mark = font(True, 40)
    d.text((X, 96), "KIRA", font=mark, fill=WHITE, anchor="ls")
    d.text((X + mark.getlength("KIRA"), 96), "KIRA", font=mark, fill=RED, anchor="ls")

    d.text((X, 172), card["brand"], font=font(False, 36), fill=GRAY, anchor="ls")
    f, lines = fit(card["name"], True, 54, 38, 780, 2)
    y = 236
    for line in lines:
        d.text((X, y), line, font=f, fill=WHITE, anchor="ls")
        y += int(f.size * 1.22)

    d.text((X, 374), card["lead"], font=font(False, 36), fill=WHITE, anchor="ls")
    f, lines = fit(card["big"], True, 104, 60, W - X * 2)
    d.text((X - 4, 472), lines[0], font=f, fill=HOT, anchor="ls")

    d.line((X, 510, W - X, 510), fill="#3A3A3C", width=2)
    x = X
    if not card["rows"]:
        d.text((X, 572), "지금 가격은 키라키라에서 확인하세요", font=font(False, 32), fill=GRAY, anchor="ls")
    for label, value in card["rows"]:
        lf, vf = font(False, 32), font(True, 42)
        d.text((x, 572), label, font=lf, fill=GRAY, anchor="ls")
        x += lf.getlength(label) + 16
        d.text((x, 572), value, font=vf, fill=WHITE, anchor="ls")
        x += vf.getlength(value) + 48
    if card["note"]:
        nf, note = fit(card["note"], False, 30, 24, int(W - X - x))
        d.text((W - X, 572), note[0], font=nf, fill=GRAY, anchor="rs")
    return im.quantize(32, dither=Image.Dither.NONE)


def main() -> None:
    cards = json.loads((ROOT / "site" / "og-cards.json").read_text(encoding="utf-8"))
    emblem = Image.open(ROOT / "src" / "og" / "emblem.png").convert("RGBA").resize((210, 210), Image.Resampling.LANCZOS)
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    for i, card in enumerate(cards):
        draw_card(card, emblem).save(OUT / f"{i}.png", optimize=True)
    size = sum(p.stat().st_size for p in OUT.iterdir())
    print(f"공유 그림 {len(cards)}장 · {size / 1e6:.1f}MB")


if __name__ == "__main__":
    main()
