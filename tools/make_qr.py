#!/usr/bin/env python3
"""QR-код со ссылкой на интерактивную доску (S10).

Пишет два файла:
  * SVG — для страницы: вектор не мылится ни на проекторе, ни при печати;
  * PNG — для карточки в Padlet, Telegram и слайдов.

Зависимость одна, ставится вручную один раз — как google-auth у tools/gsc_fetch.py:
    python -m pip install segno

Запуск:
    python -X utf8 tools/make_qr.py
    python -X utf8 tools/make_qr.py --url "https://..." --out assets/img/qr-custom

Параметры кода фиксированы осознанно: байтовый режим, коррекция M, тихая зона
4 модуля, тёмное на светлом. Инверсия, логотип в центре и обрезанная тихая зона —
главные причины, по которым QR не читается с дешёвой камеры.
"""
from __future__ import annotations

import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOARD_URL = "https://godspace.github.io/math-6-grade/trainers/fractions/math_board.html"
BORDER = 4       # тихая зона в модулях (стандарт — 4)
ERROR_LEVEL = "m"  # ~15 % восстановления: экран, блики, мятая бумага
DARK = "#1e293b"   # = --text-color на доске; контраст к белому ~12:1


def main() -> int:
    parser = argparse.ArgumentParser(description="QR-код на страницу доски (SVG + PNG)")
    parser.add_argument("--url", default=BOARD_URL, help="что кодируем")
    parser.add_argument("--out", default=str(ROOT / "assets" / "img" / "qr-math-board"),
                        help="базовый путь без расширения")
    parser.add_argument("--png-size", type=int, default=1024, help="желаемая сторона PNG, px")
    args = parser.parse_args()

    try:
        import segno
    except ImportError:
        print("Нет segno. Установите: python -m pip install segno")
        return 1

    qr = segno.make(args.url, error=ERROR_LEVEL)
    base = Path(args.out)
    base.parent.mkdir(parents=True, exist_ok=True)

    total = qr.symbol_size(scale=1, border=BORDER)[0]  # модулей вместе с тихой зоной
    svg_path = base.with_suffix(".svg")
    png_path = base.with_suffix(".png")
    qr.save(str(svg_path), scale=8, border=BORDER, dark=DARK, light="#ffffff")
    scale = max(1, round(args.png_size / total))
    qr.save(str(png_path), scale=scale, border=BORDER, dark=DARK, light="#ffffff")

    print(f"URL:        {args.url}")
    print(f"Версия:     {qr.version} ({qr.mode}, коррекция {qr.error})")
    print(f"Модулей с тихой зоной: {total} -> на экране {total * 7}px (7px на модуль)")
    print(f"SVG:        {svg_path.relative_to(ROOT)}")
    print(f"PNG:        {png_path.relative_to(ROOT)} ({total * scale}x{total * scale})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
