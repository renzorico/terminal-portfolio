"""Build the particle scenes for the cover hero from the projects' own data.

Every scene is a set of up to PARTICLES points in a unit box, each with a
colour index. Points come from real records in each project repo (trees,
listings, laws, countries, listening time), so the hero can say what one dot
is. Output goes to public/hero/: one binary file per scene plus manifest.json.

Binary layout per scene (little endian):
    uint16[count * 2]  x, y quantised to 0..65535 inside the scene box
    uint8[count]       colour index into the scene palette

Run from the repo root (needs the GitHub CLI, logged in, because one source
repo is private):
    python3 scripts/build_hero_scenes.py
"""

from __future__ import annotations

import json
import math
import random
import re
import struct
import subprocess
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
    # Share of points trimmed from each edge when framing (0 frames everything).
    # Maps use it so a handful of far-away records do not shrink the city; those
    # dots are still drawn, just outside the frame.
    frame_trim: float = 0.0
    # Scenes with the same key share one shuffle, so dot i is the same element in both.
    shuffle_key: str = ""


def fetch_raw(repo: str, path: str) -> str:
    """Read one file from a repo through the GitHub CLI (works for private repos)."""
    result = subprocess.run(
        [
            "gh",
            "api",
            f"repos/{OWNER}/{repo}/contents/{path}",
            "-H",
            "Accept: application/vnd.github.raw",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return result.stdout


def fetch_tree_paths(repo: str) -> list[str]:
    result = subprocess.run(
        [
            "gh",
            "api",
            f"repos/{OWNER}/{repo}/git/trees/HEAD?recursive=1",
            "--jq",
            "[.tree[].path]",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(result.stdout)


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


def quantile(values: list[float], share: float) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, max(0, round(share * (len(ordered) - 1))))]


def frame_box(points: list[tuple[float, float, int]], trim: float) -> list[float]:
    """The part of the unit box the hero should fit to its frame: [x0, y0, x1, y1]."""
    xs = [x for x, _, _ in points]
    ys = [y for _, y, _ in points]
    return [round(v, 4) for v in (quantile(xs, trim), quantile(ys, trim), quantile(xs, 1 - trim), quantile(ys, 1 - trim))]


def project_lonlat(lon: float, lat: float, mid_lat: float) -> tuple[float, float]:
    """Equirectangular projection, corrected for latitude; y flipped for screens."""
    return lon * math.cos(math.radians(mid_lat)), -lat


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


def trees_scene() -> Scene:
    data = json.loads(fetch_raw("trees-barcelona", "trees.json"))
    total = len(data["lon"])
    rng = random.Random(SEED)
    sample = rng.sample(range(total), PARTICLES)
    mid_lat = sum(data["lat"]) / total

    # t is days since the epoch (2007-01-01), -1 when the planting date is unknown.
    def colour(days: int) -> int:
        if days < 0:
            return 0
        year = 2007 + days / 365.25
        return 1 if year < 2014 else 2 if year < 2020 else 3

    points = [
        (*project_lonlat(data["lon"][i], data["lat"][i], mid_lat), colour(data["t"][i]))
        for i in sample
    ]
    trees_per_dot = round(total / PARTICLES)
    return Scene(
        id="trees",
        frame_trim=0.01,
        title="Barcelona's street trees",
        caption=f"{total:,} street trees. One dot is about {trees_per_dot} trees, coloured by planting year (only 22% have a date).",
        unit=f"1 dot ≈ {trees_per_dot} trees",
        source="Open Data BCN, via Barcelona plantings",
        anchor="#trees-barcelona",
        aspect=1,
        palette=[FAINT, "#9bb36a", "#56701a", "#1f3d0c"],
        legend=["No planting date", "2007–2013", "2014–2019", "2020–2026"],
        points=points,
    )


def listings_scene() -> Scene:
    data = json.loads(
        fetch_raw("31-nits", "site/public/data/barcelona_points_2026-09-17.json")
    )
    count = len(data["lat"])
    mid_lat = sum(data["lat"]) / count
    points = [
        (*project_lonlat(data["lon"][i], data["lat"][i], mid_lat), data["band"][i])
        for i in range(count)
    ]
    return Scene(
        id="listings",
        frame_trim=0.01,
        title="Airbnb, on the legal line",
        caption=f"{count:,} Barcelona listings with open dates, one dot each. Over 4 in 10 ask for 31 nights or more, just past the tourist-flat limit.",
        unit="1 dot = 1 listing",
        source="Inside Airbnb, September 2026, via 31 nits",
        anchor="#31-nits",
        aspect=1,
        palette=["#d9c39a", "#8f5800", "#1b5fa6"],
        legend=["Under 31 nights", "Exactly 31", "Over 31"],
        points=points,
    )


def laws_scene() -> Scene:
    paths = [
        path for path in fetch_tree_paths("legalize-co") if path.startswith("laws/")
    ]
    kinds = {"LEY": 0, "DECRETO": 1, "ACTO LEGISLATIVO": 2}
    records = []
    for path in paths:
        match = re.search(r"laws/co/(.+?)-[^-]+-(\d{4})\.md$", path)
        if not match:
            continue
        year = int(match.group(2))
        if 1864 <= year <= 2019:
            records.append((year, kinds.get(match.group(1), 3)))
    laws_per_dot = math.ceil(len(records) / PARTICLES)
    by_year: dict[int, Counter] = {}
    for year, kind in records:
        by_year.setdefault(year, Counter())[kind] += 1
    points = []
    columns_per_year = 2
    for year in sorted(by_year):
        # One dot per `laws_per_dot` laws of that year (the last dot may hold fewer), coloured by the kind of its first law.
        kinds_in_year = sorted(by_year[year].elements())
        for stacked, first in enumerate(range(0, len(kinds_in_year), laws_per_dot)):
            column = stacked % columns_per_year
            level = stacked // columns_per_year
            points.append(((year - 1864) * columns_per_year + column, -level, kinds_in_year[first]))
    return Scene(
        id="laws",
        title="Colombia's laws, year by year",
        caption=f"{len(records):,} Colombian laws from 1864 to 2019, stacked by year of issue. One dot is {laws_per_dot} laws.",
        unit=f"1 dot = {laws_per_dot} laws",
        source="SUIN-Juriscol, via legalize-co",
        anchor="#legalize-co",
        aspect=1,
        palette=["#3a3fae", "#9a9ddc", "#a3216e", FAINT],
        legend=["Laws", "Decrees", "Legislative acts", "Other"],
        points=points[:PARTICLES],
    )


def world_scene() -> Scene:
    hexes = json.loads(fetch_raw("how-far-is-too-far", "site/public/data/hexgrid.json"))
    country_years = json.loads(
        fetch_raw("how-far-is-too-far", "site/public/data/country_year.json")
    )
    # Hex tiles and country records are both keyed by Gleditsch-Ward code.
    regime = {int(gw): entity["years"].get("2025", {}).get("rg") for gw, entity in country_years.items()}
    rng = random.Random(SEED)
    dots_per_hex = PARTICLES // len(hexes)
    radius = 0.56
    points = []
    for gw, column, row, *_ in hexes:
        rg = regime.get(gw)
        if rg is None:
            continue
        cx = column * math.sqrt(3) + (row % 2) * math.sqrt(3) / 2
        cy = row * 1.5
        for _ in range(dots_per_hex):
            angle = rng.random() * math.tau
            distance = radius * math.sqrt(rng.random()) * math.sqrt(3)
            points.append(
                (cx + math.cos(angle) * distance, cy + math.sin(angle) * distance, rg)
            )
    counted = Counter(
        rg for vdem_id, *_ in hexes if (rg := regime.get(vdem_id)) is not None
    )
    democracies = counted[2] + counted[3]
    return Scene(
        id="world",
        title="The world's regimes in 2025",
        caption=f"One cloud per country, {sum(counted.values())} in all. {democracies} are democracies, electoral or liberal.",
        unit=f"1 cloud = 1 country",
        source="V-Dem Regimes of the World, via How Far Is Too Far?",
        anchor="#how-far-is-too-far",
        aspect=1,
        palette=["#6b1446", "#d77fb0", "#7fbcc4", "#0b6a75"],
        legend=[
            "Closed autocracy",
            "Electoral autocracy",
            "Electoral democracy",
            "Liberal democracy",
        ],
        points=points,
    )


def listening_scene() -> Scene:
    script = fetch_raw_url("https://spotify-story-nine.vercel.app/data.js")
    data = json.loads(script[script.index("=") + 1 :].rstrip().rstrip(";"))
    river = data["river"]
    artists = data["artists"]
    months = len(river["allHours"])
    minutes_per_dot = 12
    dots_per_hour = 60 / minutes_per_dot
    rng = random.Random(SEED)
    points = []
    for month in range(months):
        layers = [river["series"][index][month] for index in range(len(artists))]
        rest = max(river["allHours"][month] - sum(layers), 0)
        layers.append(rest)
        total = sum(layers)
        bottom = -total / 2  # silhouette: the stream is centred on the axis
        for index, hours in enumerate(layers):
            count = round(hours * dots_per_hour)
            for _ in range(count):
                x = month + rng.random() * 0.9
                y = bottom + rng.random() * hours
                points.append((x * STREAM_X_SCALE, y, index))
            bottom += hours
    total_hours = data["meta"]["hours"]
    return Scene(
        id="listening",
        title="Five years of my listening",
        caption=f"{total_hours:,.0f} hours of my Spotify history, May 2021 to November 2026, as a stream. One dot is {minutes_per_dot} minutes.",
        unit=f"1 dot = {minutes_per_dot} minutes",
        source="My extended streaming history, via Five years listening",
        anchor="#spotify-story",
        aspect=1,
        palette=[
            "#6d3bb8",
            "#1b5fa6",
            "#0b6a75",
            "#56701a",
            "#8f5800",
            "#a3216e",
            "#3a3fae",
            FAINT,
        ],
        legend=[*artists, "Everyone else"],
        points=points[:PARTICLES],
    )


def point_in_polygon(x: float, y: float, ring: list[list[float]]) -> bool:
    inside = False
    for index in range(len(ring)):
        x1, y1 = ring[index]
        x2, y2 = ring[index - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def matcha_scene() -> Scene:
    data = json.loads(fetch_raw("gentrification-analysis", "story/artifact/data.json"))["bcn"]
    rng = random.Random(SEED)
    features = data["geo"]["features"]

    def outer_ring(geometry: dict) -> list[list[float]]:
        # Largest outer ring of a Polygon or MultiPolygon.
        if geometry["type"] == "Polygon":
            return geometry["coordinates"][0]
        return max((polygon[0] for polygon in geometry["coordinates"]), key=len)

    rings = [outer_ring(feature["geometry"]) for feature in features]
    all_lats = [lat for ring in rings for _, lat in ring]
    mid_lat = sum(all_lats) / len(all_lats)
    points = []
    totals = Counter()
    for feature, ring in zip(features, rings):
        lons = [lon for lon, _ in ring]
        lats = [lat for _, lat in ring]
        for category, key in ((0, "traditional"), (1, "trend")):
            count = feature["properties"].get(key) or 0
            totals[key] += count
            placed = 0
            while placed < count:
                lon = rng.uniform(min(lons), max(lons))
                lat = rng.uniform(min(lats), max(lats))
                if point_in_polygon(lon, lat, ring):
                    points.append((*project_lonlat(lon, lat, mid_lat), category))
                    placed += 1
    return Scene(
        id="matcha",
        title="Matcha, pilates and brunch",
        caption=f"{totals['trend'] + totals['traditional']:,} classified places in Barcelona, one dot each, placed at random inside their neighbourhood. Trend places in green.",
        unit="1 dot = 1 place",
        source="Overture Maps places, via Matcha Index",
        anchor="#matcha-index",
        aspect=1,
        palette=[FAINT, "#56701a"],
        legend=["Traditional (bar, bakery, tasca...)", "Trend (matcha, specialty coffee, pilates...)"],
        points=points[:PARTICLES],
    )


def fetch_raw_url(url: str) -> str:
    result = subprocess.run(
        ["curl", "-sSf", url], check=True, capture_output=True, text=True
    )
    return result.stdout


def write_scene(scene: Scene) -> dict:
    rng = random.Random(f"{SEED}-{scene.shuffle_key or scene.id}")
    # Shuffle so each particle flies to an unrelated place between scenes; scenes
    # sharing a shuffle key keep dot i on the same element (the BIM model and its schedule).
    order = list(range(len(scene.points)))
    rng.shuffle(order)
    points = [scene.points[index] for index in order]
    fitted, aspect = normalise(points)
    view = frame_box(fitted, scene.frame_trim)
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
    scenes = [
        *bim_scenes(),
        trees_scene(),
        listings_scene(),
        matcha_scene(),
        laws_scene(),
        world_scene(),
        listening_scene(),
    ]
    manifest = {
        "particles": PARTICLES,
        "scenes": [write_scene(scene) for scene in scenes],
    }
    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n"
    )


if __name__ == "__main__":
    main()
