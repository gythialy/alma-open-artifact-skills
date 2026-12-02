#!/usr/bin/env python3
"""Compute WCAG contrast ratios for two CSS colors."""

import argparse
import re
import sys


def parse_color(value):
    value = value.strip()
    if value.startswith("#"):
        hex_part = value[1:]
        if len(hex_part) == 3:
            hex_part = "".join(ch * 2 for ch in hex_part)
        if len(hex_part) == 6 and re.fullmatch(r"[0-9a-fA-F]{6}", hex_part):
            return tuple(int(hex_part[i:i + 2], 16) / 255 for i in (0, 2, 4)), 1.0
        if len(hex_part) == 8 and re.fullmatch(r"[0-9a-fA-F]{8}", hex_part):
            rgb = tuple(int(hex_part[i:i + 2], 16) / 255 for i in (0, 2, 4))
            return rgb, int(hex_part[6:8], 16) / 255
    match = re.fullmatch(r"rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\)", value)
    if match:
        rgb = tuple(int(match.group(i)) / 255 for i in (1, 2, 3))
        alpha = float(match.group(4)) if match.group(4) else 1.0
        return rgb, alpha
    raise ValueError(f"unsupported color: {value}")


def blend(rgb, alpha, background):
    return tuple(c * alpha + b * (1 - alpha) for c, b in zip(rgb, background))


def luminance(rgb):
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def ratio(foreground, background):
    a, b = sorted((luminance(foreground), luminance(background)), reverse=True)
    return (a + 0.05) / (b + 0.05)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("foreground", help="CSS color, e.g. #7C8A80 or rgba(0,0,0,.6)")
    parser.add_argument("background", nargs="?", default="#FFFFFF", help="CSS color behind it")
    parser.add_argument("--large", action="store_true", help="also report ≥24px / bold-18px threshold")
    args = parser.parse_args()

    try:
        fg_rgb, fg_alpha = parse_color(args.foreground)
        bg_rgb, bg_alpha = parse_color(args.background)
    except ValueError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2

    background = blend(bg_rgb, bg_alpha, (1.0, 1.0, 1.0))
    foreground = blend(fg_rgb, fg_alpha, background)
    value = ratio(foreground, background)

    print(f"foreground: {args.foreground} on {args.background}")
    print(f"ratio: {value:.2f}:1")
    print(f"normal text AA (>=4.5): {'PASS' if value >= 4.5 else 'FAIL'}")
    if args.large:
        print(f"large text / UI AA (>=3): {'PASS' if value >= 3 else 'FAIL'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
