import type { ReactNode } from "react";

import type { DrawingMotif } from "@/lib/project-schema";

/**
 * Schematic drawings for featured sheets. Each motif is authored SVG drawn in
 * the sheet's pen (`currentColor`) with ink for baselines. Shapes vary per
 * project through a seed taken from the slug, so two sheets with the same
 * motif never look identical. The drawings are illustrations, not data: the
 * caption says "Not to scale", and they carry no numbers.
 */

const WIDTH = 960;
const HEIGHT = 200;
const PAD = 16;
const BASELINE = HEIGHT - 28;

type Random = () => number;
type Point = readonly [number, number];

/** Small deterministic PRNG (mulberry32) so server renders are stable. */
function seededRandom(seedText: string): Random {
  let seed = 0;
  for (const char of seedText) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) | 0;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const PEN = { stroke: "currentColor", fill: "none", vectorEffect: "non-scaling-stroke" } as const;
const INK = { stroke: "var(--ink)", fill: "none", vectorEffect: "non-scaling-stroke" } as const;

function Baseline() {
  return <line {...INK} x1={PAD} x2={WIDTH - PAD} y1={BASELINE} y2={BASELINE} strokeWidth={1} />;
}

/** Histogram with one tall pair of bars and a dimension line over them. */
function Distribution({ random }: { random: Random }) {
  const count = 48;
  const step = (WIDTH - PAD * 2) / count;
  const spike = 24 + Math.floor(random() * 10);
  const bars = Array.from({ length: count }, (_, index) => {
    const position = index / count;
    const hump = Math.exp(-((position - 0.22) ** 2) / 0.012) * 0.55 + Math.exp(-((position - 0.75) ** 2) / 0.03) * 0.3;
    const isSpike = index === spike || index === spike + 1;
    const height = isSpike ? 150 : Math.max(6, (hump + random() * 0.08) * 150);
    return { x: PAD + index * step, height, isSpike };
  });
  const dimensionY = BASELINE - 162;
  const left = bars[spike].x;
  const right = bars[spike + 1].x + step - 3;
  return (
    <>
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={BASELINE - bar.height}
          width={step - 3}
          height={bar.height}
          {...PEN}
          fill={bar.isSpike ? "currentColor" : "none"}
          strokeWidth={1.5}
        />
      ))}
      <line {...PEN} x1={left} x2={right} y1={dimensionY} y2={dimensionY} strokeWidth={1} />
      <line {...PEN} x1={left} x2={left} y1={dimensionY - 6} y2={dimensionY + 6} strokeWidth={1} />
      <line {...PEN} x1={right} x2={right} y1={dimensionY - 6} y2={dimensionY + 6} strokeWidth={1} />
      <Baseline />
    </>
  );
}

/** A trunk of commits with branches that leave and merge back. */
function CommitGraph({ random }: { random: Random }) {
  const trunkY = 120;
  const count = 22;
  const step = (WIDTH - PAD * 4) / (count - 1);
  const commits = Array.from({ length: count }, (_, index) => PAD * 2 + index * step);
  const branches = [
    { from: 2, to: 7, y: 60 },
    { from: 9, to: 13, y: 40 },
    { from: 15, to: 20, y: 70 },
  ].map((branch) => ({ ...branch, from: branch.from + Math.floor(random() * 2) }));
  return (
    <>
      <line {...INK} x1={PAD} x2={WIDTH - PAD} y1={trunkY} y2={trunkY} strokeWidth={1.5} />
      {branches.map((branch) => {
        const start = commits[branch.from];
        const end = commits[branch.to];
        const bend = step * 0.8;
        const nodes = commits.slice(branch.from + 1, branch.to);
        return (
          <g key={branch.from}>
            <path
              {...PEN}
              strokeWidth={1.5}
              d={`M${start} ${trunkY} C${start + bend} ${trunkY}, ${start} ${branch.y}, ${start + bend} ${branch.y} L${end - bend} ${branch.y} C${end} ${branch.y}, ${end - bend} ${trunkY}, ${end} ${trunkY}`}
            />
            {nodes.slice(1, -1).map((x) => (
              <circle key={x} cx={x} cy={branch.y} r={5} {...PEN} fill="var(--paper)" strokeWidth={1.5} />
            ))}
          </g>
        );
      })}
      {commits.map((x, index) => (
        <circle
          key={x}
          cx={x}
          cy={trunkY}
          r={6}
          {...PEN}
          fill={index % 5 === 0 ? "currentColor" : "var(--paper)"}
          strokeWidth={1.5}
        />
      ))}
      <Baseline />
    </>
  );
}

/** A halftone field: dot size grows toward a few seeded centers, like a density map. */
function DotMap({ random }: { random: Random }) {
  const spacing = 13;
  const columns = Math.floor((WIDTH - PAD * 2) / spacing);
  const rows = Math.floor((BASELINE - PAD) / spacing);
  const centers = Array.from({ length: 4 }, () => ({
    x: 0.1 + random() * 0.8,
    y: 0.2 + random() * 0.6,
    spread: 0.05 + random() * 0.06,
  }));
  const dots: ReactNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const u = column / columns;
      const v = (row / rows) * 0.35;
      const density = Math.max(
        ...centers.map((center) => Math.exp(-(((u - center.x) ** 2 + (v - center.y * 0.35) ** 2) / center.spread ** 2))),
      );
      const cx = PAD + column * spacing + spacing / 2;
      const cy = PAD + row * spacing + spacing / 2;
      dots.push(
        density > 0.12 ? (
          <circle key={`${row}-${column}`} cx={cx} cy={cy} r={1.5 + density * 4} fill="currentColor" />
        ) : (
          <circle key={`${row}-${column}`} cx={cx} cy={cy} r={1.2} fill="var(--ink)" />
        ),
      );
    }
  }
  return (
    <>
      {dots}
      <Baseline />
    </>
  );
}

function TextLines({ x, width, random, rows }: { x: number; width: number; random: Random; rows: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <rect
          key={row}
          x={x}
          y={PAD + 6 + row * 22}
          width={width * (0.55 + random() * 0.45)}
          height={4}
          fill="var(--ink-soft)"
        />
      ))}
    </>
  );
}

/** Two versions of an article: one line struck out on the left, its replacement on the right. */
function Diff({ random }: { random: Random }) {
  const rows = 7;
  const columnWidth = 380;
  const leftX = PAD;
  const rightX = WIDTH - PAD - columnWidth;
  const changed = 2 + Math.floor(random() * 3);
  const changedY = PAD + 8 + changed * 22;
  return (
    <>
      <TextLines x={leftX} width={columnWidth} random={random} rows={rows} />
      <TextLines x={rightX} width={columnWidth} random={random} rows={rows} />
      <line {...PEN} x1={leftX - 4} x2={leftX + columnWidth * 0.8} y1={changedY} y2={changedY} strokeWidth={2} />
      <rect x={rightX - 6} y={changedY - 10} width={columnWidth * 0.9} height={20} {...PEN} strokeWidth={1.5} />
      <path
        {...PEN}
        strokeWidth={1.5}
        d={`M${leftX + columnWidth + 24} ${changedY} L${rightX - 30} ${changedY} M${rightX - 40} ${changedY - 7} L${rightX - 30} ${changedY} L${rightX - 40} ${changedY + 7}`}
      />
      <Baseline />
    </>
  );
}

/** City blocks on a street grid, a few of them hatched. */
function BlockPlan({ random, patternId }: { random: Random; patternId: string }) {
  const columns = 14;
  const rows = 4;
  const street = 10;
  const blockWidth = (WIDTH - PAD * 2 - street * (columns - 1)) / columns;
  const blockHeight = (BASELINE - PAD - street * (rows - 1) - 8) / rows;
  const blocks: ReactNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const hatched = random() < 0.22;
      blocks.push(
        <rect
          key={`${row}-${column}`}
          x={PAD + column * (blockWidth + street)}
          y={PAD + row * (blockHeight + street)}
          width={blockWidth}
          height={blockHeight}
          {...(hatched ? PEN : INK)}
          fill={hatched ? `url(#${patternId})` : "none"}
          strokeWidth={hatched ? 1.5 : 1}
        />,
      );
    }
  }
  return (
    <>
      <defs>
        <pattern id={patternId} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={7} stroke="currentColor" strokeWidth={2} />
        </pattern>
      </defs>
      {blocks}
      <Baseline />
    </>
  );
}

/** Rows of words, with one topic picked out in pen. */
function Corpus({ random }: { random: Random }) {
  const rows = 7;
  const words: ReactNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    let x = PAD;
    let index = 0;
    while (x < WIDTH - PAD - 20) {
      const width = Math.min(12 + random() * 54, WIDTH - PAD - x);
      const highlighted = random() < 0.08;
      words.push(
        <rect
          key={`${row}-${index}`}
          x={x}
          y={PAD + 4 + row * 22}
          width={width}
          height={highlighted ? 8 : 4}
          fill={highlighted ? "currentColor" : "var(--ink-soft)"}
        />,
      );
      x += width + 8;
      index += 1;
    }
  }
  return (
    <>
      {words}
      <Baseline />
    </>
  );
}

/** Statements with a five-point answer scale; one box marked per row. */
function Ballot({ random }: { random: Random }) {
  const rows = 6;
  const boxes = 5;
  const box = 16;
  const gap = 22;
  const scaleWidth = boxes * box + (boxes - 1) * gap;
  const scaleX = WIDTH - PAD - scaleWidth;
  return (
    <>
      {Array.from({ length: rows }, (_, row) => {
        const y = PAD + row * 25;
        const marked = Math.floor(random() * boxes);
        return (
          <g key={row}>
            <rect x={PAD} y={y + 6} width={(scaleX - PAD - 48) * (0.5 + random() * 0.5)} height={4} fill="var(--ink-soft)" />
            {Array.from({ length: boxes }, (_, column) => {
              const x = scaleX + column * (box + gap);
              return (
                <g key={column}>
                  <rect x={x} y={y} width={box} height={box} {...INK} strokeWidth={1} />
                  {column === marked && (
                    <path {...PEN} strokeWidth={2.5} d={`M${x + 3} ${y + 3} L${x + box - 3} ${y + box - 3} M${x + box - 3} ${y + 3} L${x + 3} ${y + box - 3}`} />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
      <Baseline />
    </>
  );
}

/** A dense run of thin bars over an axis split into equal periods. */
function Timeline({ random }: { random: Random }) {
  const periods = 5;
  const bars = 150;
  const step = (WIDTH - PAD * 2) / bars;
  const periodWidth = (WIDTH - PAD * 2) / periods;
  return (
    <>
      {Array.from({ length: bars }, (_, index) => {
        const wave = 0.45 + 0.35 * Math.sin(index / 9) * Math.sin(index / 23);
        const height = Math.max(4, (wave + random() * 0.25) * 140);
        const x = PAD + index * step + step / 2;
        return <line key={index} {...PEN} x1={x} x2={x} y1={BASELINE} y2={BASELINE - height} strokeWidth={1.5} />;
      })}
      {Array.from({ length: periods + 1 }, (_, index) => {
        const x = PAD + index * periodWidth;
        return <line key={index} {...INK} x1={x} x2={x} y1={BASELINE} y2={BASELINE + 10} strokeWidth={1} />;
      })}
      <Baseline />
    </>
  );
}

/** A text buffer as a tile map: walls in ink, a cursor block and the motions it took, in pen. */
function Buffer({ random }: { random: Random }) {
  const tile = 20;
  const columns = Math.floor((WIDTH - PAD * 2) / tile);
  const rows = Math.floor((BASELINE - PAD) / tile);
  const tiles: ReactNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = PAD + column * tile;
      const y = PAD + row * tile;
      const wall = row === 0 || row === rows - 1 || random() < 0.12;
      tiles.push(
        wall ? (
          <rect key={`${row}-${column}`} x={x + 2} y={y + 2} width={tile - 4} height={tile - 4} fill="var(--ink)" opacity={0.75} />
        ) : (
          <rect key={`${row}-${column}`} x={x + 8} y={y + 9} width={4} height={2} fill="var(--ink-soft)" />
        ),
      );
    }
  }
  // A route of motions: long horizontal hops (w, f) and vertical jumps (j, G), ending on the cursor.
  const route: Point[] = [[2, 1]];
  let column = 2;
  let row = 1;
  while (column < columns - 6) {
    column += 4 + Math.floor(random() * 6);
    route.push([column, row]);
    const nextRow = 1 + Math.floor(random() * (rows - 2));
    if (nextRow !== row) {
      row = nextRow;
      route.push([column, row]);
    }
  }
  const center = ([c, r]: Point) => [PAD + c * tile + tile / 2, PAD + r * tile + tile / 2] as const;
  const path = route.map((point, index) => `${index === 0 ? "M" : "L"}${center(point).join(" ")}`).join(" ");
  const [cursorX, cursorY] = center(route[route.length - 1]);
  return (
    <>
      {tiles}
      <path d={path} {...PEN} strokeWidth={2} strokeDasharray="6 5" />
      {route.slice(0, -1).map((point) => {
        const [x, y] = center(point);
        return <circle key={point.join("-")} cx={x} cy={y} r={3.5} fill="currentColor" />;
      })}
      <rect x={cursorX - tile / 2 + 1} y={cursorY - tile / 2 + 1} width={tile - 2} height={tile - 2} fill="currentColor" />
      <Baseline />
    </>
  );
}

function Motif({ motif, slug }: { motif: DrawingMotif; slug: string }) {
  const random = seededRandom(slug);
  switch (motif) {
    case "distribution":
      return <Distribution random={random} />;
    case "commit-graph":
      return <CommitGraph random={random} />;
    case "dot-map":
      return <DotMap random={random} />;
    case "diff":
      return <Diff random={random} />;
    case "block-plan":
      return <BlockPlan random={random} patternId={`hatch-${slug}`} />;
    case "corpus":
      return <Corpus random={random} />;
    case "ballot":
      return <Ballot random={random} />;
    case "timeline":
      return <Timeline random={random} />;
    case "buffer":
      return <Buffer random={random} />;
  }
}

/**
 * Where to anchor the crop when a narrow screen shows only the middle of the
 * drawing (see `.detail__drawing` at 640px). Ballot keeps its answer boxes.
 */
const CROP_ANCHOR: Partial<Record<DrawingMotif, string>> = { ballot: "xMaxYMid" };

/** The drawing itself: decorative, so it is hidden from assistive tech. */
export default function SheetDrawing({ motif, slug }: { motif: DrawingMotif; slug: string }) {
  return (
    <svg
      className="detail__drawing"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio={`${CROP_ANCHOR[motif] ?? "xMidYMid"} slice`}
      aria-hidden="true"
      focusable="false"
    >
      <Motif motif={motif} slug={slug} />
    </svg>
  );
}
