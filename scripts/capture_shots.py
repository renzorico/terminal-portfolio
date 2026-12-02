"""Capture each live project and derive its sheet colours from the capture.

For every project entry with a live link, headless Chrome takes a 1440x900
screenshot, saved as public/shots/<slug>.webp. ImageMagick then reduces the
image to a few colours: the most common one becomes the sheet's ground, the
most saturated common one its accent, and the ink is black or white,
whichever reads better on the ground. Results go to content/shots.json, which
the site reads at build time. A sheet without an entry keeps the paper theme.

Run from the repo root (needs Google Chrome, ImageMagick and cwebp):
    python3 scripts/capture_shots.py                 # every live project
    python3 scripts/capture_shots.py un-speeches     # only these slugs
    python3 scripts/capture_shots.py --from-png un-speeches=/path/shot.png
"""

from __future__ import annotations

import colorsys
import json
import subprocess
import sys
import tempfile
from pathlib import Path

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PROJECTS = Path("content/projects")
SHOTS_DIR = Path("public/shots")
THEMES_FILE = Path("content/shots.json")
WIDTH, HEIGHT = 1440, 900
WEBP_QUALITY = "80"
PALETTE_SIZE = 16
# A capture smaller than this is almost always a blank or sleeping page.
MIN_PNG_BYTES = 30_000


def capture(url: str, out_png: Path) -> bool:
    subprocess.run(
        [
            CHROME,
            "--headless=new",
            "--hide-scrollbars",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            f"--window-size={WIDTH},{HEIGHT}",
            "--force-device-scale-factor=1",
            "--virtual-time-budget=15000",
            f"--screenshot={out_png}",
            url,
        ],
        check=False,
        capture_output=True,
    )
    return out_png.exists() and out_png.stat().st_size >= MIN_PNG_BYTES


def palette(png: Path) -> list[tuple[int, tuple[int, int, int]]]:
    """Most common colours as (pixel count, rgb), largest first."""
    result = subprocess.run(
        [
            "magick",
            str(png),
            "-resize",
            "160x100",
            "-colors",
            str(PALETTE_SIZE),
            "-format",
            "%c",
            "histogram:info:-",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    colours = []
    for line in result.stdout.splitlines():
        count_part, _, rest = line.strip().partition(":")
        rgb = rest.split("(")[1].split(")")[0].split(",")[:3]
        colours.append((int(count_part), tuple(int(float(value)) for value in rgb)))
    return sorted(colours, reverse=True)


def luminance(rgb: tuple[int, int, int]) -> float:
    def channel(value: int) -> float:
        value /= 255
        return value / 12.92 if value <= 0.03928 else ((value + 0.055) / 1.055) ** 2.4

    red, green, blue = (channel(value) for value in rgb)
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue


def contrast(first: tuple[int, int, int], second: tuple[int, int, int]) -> float:
    light, dark = sorted((luminance(first), luminance(second)), reverse=True)
    return (light + 0.05) / (dark + 0.05)


def hex_colour(rgb: tuple[int, int, int]) -> str:
    return "#{:02x}{:02x}{:02x}".format(*rgb)


def theme(png: Path) -> dict[str, str]:
    colours = palette(png)
    ground = colours[0][1]
    ink = (
        (20, 20, 20)
        if contrast(ground, (20, 20, 20)) >= contrast(ground, (250, 250, 248))
        else (250, 250, 248)
    )
    total = sum(count for count, _ in colours)

    def saturation(rgb: tuple[int, int, int]) -> float:
        return colorsys.rgb_to_hsv(*(value / 255 for value in rgb))[1]

    # Accent: the most saturated colour that covers at least 0.3% of the page and reads on the ground.
    candidates = [
        rgb
        for count, rgb in colours
        if count / total >= 0.003 and contrast(rgb, ground) >= 2.2
    ]
    accent = max(candidates, key=saturation, default=ink)
    if saturation(accent) < 0.2:
        accent = ink
    return {
        "ground": hex_colour(ground),
        "ink": hex_colour(ink),
        "accent": hex_colour(accent),
    }


def to_webp(png: Path, slug: str) -> None:
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "cwebp",
            "-quiet",
            "-q",
            WEBP_QUALITY,
            str(png),
            "-o",
            str(SHOTS_DIR / f"{slug}.webp"),
        ],
        check=True,
    )


def main(argv: list[str]) -> None:
    themes = json.loads(THEMES_FILE.read_text()) if THEMES_FILE.exists() else {}
    manual = (
        dict(arg.split("=", 1) for arg in argv[argv.index("--from-png") + 1 :])
        if "--from-png" in argv
        else {}
    )
    only = set(manual) or {arg for arg in argv if not arg.startswith("--")}
    entries = [json.loads(path.read_text()) for path in sorted(PROJECTS.glob("*.json"))]
    with tempfile.TemporaryDirectory() as tmp:
        for entry in entries:
            slug, live = entry["slug"], entry["links"].get("live")
            if only and slug not in only:
                continue
            png = Path(manual[slug]) if slug in manual else Path(tmp) / f"{slug}.png"
            if slug not in manual and (not live or not capture(live, png)):
                print(
                    f"{slug}: skipped ({'no live link' if not live else 'capture looked blank'})"
                )
                continue
            to_webp(png, slug)
            # Hand-tuned values survive a re-capture: "focus" always, and any key listed in "keep".
            previous = themes.get(slug, {})
            kept = {key: previous[key] for key in ("focus", *previous.get("keep", [])) if key in previous}
            themes[slug] = {**theme(png), **kept, **({"keep": previous["keep"]} if "keep" in previous else {})}
            print(f"{slug}: {themes[slug]}")
    THEMES_FILE.write_text(json.dumps(dict(sorted(themes.items())), indent=2) + "\n")


if __name__ == "__main__":
    main(sys.argv[1:])
