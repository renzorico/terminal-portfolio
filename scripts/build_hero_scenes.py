"""Build the BIM drawing on the notes sheet: a six-storey frame and its schedule.

The same 12,500 dots draw the model (coloured by element category) and then
regroup into one stack per category, so dot i is the same element in both.
Output goes to public/hero/: one binary per scene plus manifest.json.

Binary layout per scene (little endian):
    uint16[count * 2]  x, y quantised to 0..65535 inside the scene box
    uint8[count]       colour index into the scene palette

Run from the repo root:
    python3 scripts/build_hero_scenes.py
"""

from __future__ import annotations

import json
import math
import random
import struct
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

OWNER = "renzorico"
OUT_DIR = Path("public/hero")
PARTICLES = 12_500
QUANT = 65_535
SEED = 29

INK = "#141414"
# Months are stretched so the listening stream reads about 2.5 times wider than tall.
STREAM_X_SCALE = 2.6
FAINT = "#c8c8bf"


@dataclass
class Scene:
    """One frame of the hero: real points, what a dot means, and where it comes from."""

    id: str
    title: str
    caption: str
    unit: str
    source: str
    anchor: str
    aspect: float  # width / height of the scene box
    palette: list[str]
    legend: list[str]
    points: list[tuple[float, float, int]] = field(default_factory=list)
    # Scenes with the same key share one shuffle, so dot i is the same element in both.
    shuffle_key: str = ""




def normalise(
    points: list[tuple[float, float, int]],
) -> tuple[list[tuple[float, float, int]], float]:
    """Fit points into a unit box keeping their aspect ratio; y grows downwards."""
    xs = [x for x, _, _ in points]
    ys = [y for _, y, _ in points]
    min_x, max_x, min_y, max_y = min(xs), max(xs), min(ys), max(ys)
    width, height = max_x - min_x or 1, max_y - min_y or 1
    scale = max(width, height)
    fitted = [((x - min_x) / scale, (y - min_y) / scale, c) for x, y, c in points]
    return fitted, width / height




BIM_CATEGORIES = ["Columns", "Slabs and beams", "Curtain wall", "Core"]
BIM_PALETTE = ["#3a3fae", "#1b5fa6", "#7fbcc4", "#8f5800"]


def bim_elements() -> list[tuple[tuple[float, float, float], tuple[float, float, float], int, float]]:
    """A six-storey frame as BIM elements: (start, end, category, dot weight)."""
    bays_x, bays_y, floors, storey = 3, 2, 6, 0.42
    top = floors * storey
    elements = []
    for x in range(bays_x + 1):
        for y in range(bays_y + 1):
            elements.append(((x, y, 0), (x, y, top), 0, 1.6))
    for floor in range(floors + 1):
        z = floor * storey
        for y in range(bays_y + 1):
            elements.append(((0, y, z), (bays_x, y, z), 1, 1.0))
        for x in range(bays_x + 1):
            elements.append(((x, 0, z), (x, bays_y, z), 1, 1.0))
    # Curtain wall on the two faces the axonometric shows: mullions and transoms.
    for step in range(bays_x * 4 + 1):
        u = step / 4
        elements.append(((u, 0, 0), (u, 0, top), 2, 0.55))
    for step in range(bays_y * 4 + 1):
        u = step / 4
        elements.append(((bays_x, u, 0), (bays_x, u, top), 2, 0.55))
    for floor in range(floors * 2 + 1):
        z = floor * storey / 2
        elements.append(((0, 0, z), (bays_x, 0, z), 2, 0.55))
        elements.append(((bays_x, 0, z), (bays_x, bays_y, z), 2, 0.55))
    # Stair and lift core, rising above the roof.
    x0, x1, y0, y1, z1 = 1.2, 1.8, 0.7, 1.3, top + 0.35
    corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for index, (x, y) in enumerate(corners):
        nx, ny = corners[(index + 1) % 4]
        elements.append(((x, y, 0), (x, y, z1), 3, 1.3))
        elements.append(((x, y, z1), (nx, ny, z1), 3, 1.3))
    return elements


def bim_scenes() -> tuple[Scene, Scene]:
    """The BIM model, then the same dots as its schedule: one element category per stack."""
    cos30, sin30 = math.cos(math.pi / 6), math.sin(math.pi / 6)

    def iso(x: float, y: float, z: float) -> tuple[float, float]:
        return (x - y) * cos30, -(x + y) * sin30 - z

    elements = bim_elements()
    weighted = [math.dist(iso(*a), iso(*b)) * weight for a, b, _, weight in elements]
    total = sum(weighted)
    rng = random.Random(SEED)
    model: list[tuple[float, float, int]] = []
    for (a, b, category, _), share in zip(elements, weighted):
        start, end = iso(*a), iso(*b)
        for _ in range(round(PARTICLES * share / total)):
            t = rng.random()
            model.append((start[0] + (end[0] - start[0]) * t + rng.gauss(0, 0.004), start[1] + (end[1] - start[1]) * t + rng.gauss(0, 0.004), category))
    model = model[:PARTICLES]

    # Schedule: each category becomes a stack of dots, like rows counted in a table.
    stack_width = 44
    gap = 12
    placed = Counter()
    schedule = []
    for _, _, category in model:
        slot = placed[category]
        placed[category] += 1
        column = category * (stack_width + gap) + slot % stack_width
        schedule.append((column, -(slot // stack_width), category))

    common = dict(palette=BIM_PALETTE, legend=BIM_CATEGORIES, shuffle_key="bim")
    building = Scene(
        id="bim",
        title="A BIM model",
        caption="Where I started: architecture, then BIM. A six-storey frame drawn with 12,500 dots, coloured by element category.",
        unit="1 building",
        source="Drawn for this page",
        anchor="#about",
        aspect=1,
        points=model,
        **common,
    )
    as_data = Scene(
        id="schedule",
        title="The same model, as data",
        caption="Same dots, regrouped by category. A BIM model is really a database, which is how I ended up in data.",
        unit="1 model = 1 table",
        source="The building before",
        anchor="#about",
        aspect=1,
        points=schedule,
        **common,
    )
    return building, as_data










def write_scene(scene: Scene) -> dict:
    rng = random.Random(f"{SEED}-{scene.shuffle_key or scene.id}")
    # Shuffle so each particle flies to an unrelated place between scenes; scenes
    # sharing a shuffle key keep dot i on the same element (the BIM model and its schedule).
    order = list(range(len(scene.points)))
    rng.shuffle(order)
    points = [scene.points[index] for index in order]
    fitted, aspect = normalise(points)
    view = [0.0, 0.0, round(max(x for x, _, _ in fitted), 4), round(max(y for _, y, _ in fitted), 4)]
    xs = [round(x * QUANT) for x, _, _ in fitted]
    ys = [round(y * QUANT) for _, y, _ in fitted]
    colours = [c for _, _, c in fitted]
    payload = bytearray()
    for x, y in zip(xs, ys):
        payload += struct.pack("<HH", x, y)
    payload += bytes(colours)
    path = OUT_DIR / f"{scene.id}.bin"
    path.write_bytes(payload)
    print(
        f"{scene.id}: {len(points):,} dots, aspect {aspect:.2f}, {len(payload) / 1024:.0f} KB"
    )
    return {
        "id": scene.id,
        "title": scene.title,
        "caption": scene.caption,
        "unit": scene.unit,
        "source": scene.source,
        "anchor": scene.anchor,
        "count": len(points),
        "aspect": round(aspect, 4),
        "view": view,
        "palette": scene.palette,
        "legend": scene.legend,
    }


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    scenes = [*bim_scenes()]
    manifest = {
        "particles": PARTICLES,
        "scenes": [write_scene(scene) for scene in scenes],
    }
    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n"
    )


if __name__ == "__main__":
    main()
