import type { CSSProperties } from "react";

/**
 * The cover drawing: one set of points travels left to right through four
 * stages of the same career. A building in axonometric, the BIM model pulled
 * apart into slabs, the model flattened into a table, the table read as a
 * scatter with a trend. Earlier stages stay behind as faint construction
 * lines, so the still frame (reduced motion, no CSS animation) tells the
 * whole story too.
 *
 * Geometry is computed at render time on the server; the motion is CSS only
 * (`.path__dot` keyframes read per-dot custom properties).
 */

const WIDTH = 960;
const HEIGHT = 300;
const COLUMN = WIDTH / 4;
const GROUND = 250;
const DOT_COUNT = 72;
const ISO_COS = Math.cos(Math.PI / 6);
const ISO_SIN = Math.sin(Math.PI / 6);

type Point = readonly [number, number];
type Point3 = readonly [number, number, number];
type Segment = readonly [Point, Point];

function columnCenter(index: number): number {
  return COLUMN * index + COLUMN / 2;
}

/** Isometric projection of a unit-scaled 3D point into a column. */
function iso(column: number, scale: number, [x, y, z]: Point3): Point {
  return [columnCenter(column) + (x - y) * ISO_COS * scale, GROUND - (x + y) * ISO_SIN * scale - z * scale];
}

function length([a, b]: Segment): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/** Spread `count` points along segments in proportion to their length. */
function sampleSegments(segments: Segment[], count: number): Point[] {
  const total = segments.reduce((sum, segment) => sum + length(segment), 0);
  const points: Point[] = [];
  for (let index = 0; index < count; index += 1) {
    let distance = ((index + 0.5) / count) * total;
    for (const segment of segments) {
      const segmentLength = length(segment);
      if (distance <= segmentLength) {
        const t = distance / segmentLength;
        const [a, b] = segment;
        points.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        break;
      }
      distance -= segmentLength;
    }
  }
  return points;
}

/** Stage 1: a gabled house in axonometric. */
function buildingSegments(): Segment[] {
  const scale = 78;
  // Lift by half a unit so the nearest corner of the footprint sits on the ground line.
  const corner = (x: number, y: number, z: number) => iso(0, scale, [x - 0.5, y - 0.5, z + 0.5]);
  const base: Point3[] = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
  ];
  const segments: Segment[] = [];
  base.forEach(([x, y], index) => {
    const [nextX, nextY] = base[(index + 1) % base.length];
    segments.push([corner(x, y, 0), corner(nextX, nextY, 0)]);
    segments.push([corner(x, y, 1), corner(nextX, nextY, 1)]);
    segments.push([corner(x, y, 0), corner(x, y, 1)]);
  });
  const ridgeStart = corner(0, 0.5, 1.6);
  const ridgeEnd = corner(1, 0.5, 1.6);
  segments.push([ridgeStart, ridgeEnd]);
  segments.push([corner(0, 0, 1), ridgeStart], [corner(0, 1, 1), ridgeStart]);
  segments.push([corner(1, 0, 1), ridgeEnd], [corner(1, 1, 1), ridgeEnd]);
  return segments;
}

/** Stage 2: the model pulled apart into three floor slabs and their columns. */
function bimSegments(): Segment[] {
  const scale = 70;
  const segments: Segment[] = [];
  const levels = [0.6, 1.4, 2.2];
  for (const level of levels) {
    const slab: Point[] = [
      iso(1, scale, [-0.6, -0.6, level]),
      iso(1, scale, [0.6, -0.6, level]),
      iso(1, scale, [0.6, 0.6, level]),
      iso(1, scale, [-0.6, 0.6, level]),
    ];
    slab.forEach((point, index) => segments.push([point, slab[(index + 1) % slab.length]]));
  }
  for (const [x, y] of [
    [-0.45, -0.45],
    [0.45, 0.45],
  ] as const) {
    segments.push([iso(1, scale, [x, y, 0.6]), iso(1, scale, [x, y, 2.2])]);
  }
  return segments;
}

const TABLE_ROWS = 12;
const TABLE_COLUMNS = 6;
const TABLE_TOP = 62;
const TABLE_ROW_HEIGHT = 15;
const TABLE_COLUMN_WIDTH = 30;

/** Stage 3: every element becomes a row; each dot is a cell. */
function tablePoints(): Point[] {
  const left = columnCenter(2) - ((TABLE_COLUMNS - 1) * TABLE_COLUMN_WIDTH) / 2;
  const points: Point[] = [];
  for (let row = 0; row < TABLE_ROWS; row += 1) {
    for (let column = 0; column < TABLE_COLUMNS; column += 1) {
      points.push([left + column * TABLE_COLUMN_WIDTH, TABLE_TOP + row * TABLE_ROW_HEIGHT]);
    }
  }
  return points;
}

function tableSegments(): Segment[] {
  const left = columnCenter(2) - ((TABLE_COLUMNS - 1) * TABLE_COLUMN_WIDTH) / 2 - TABLE_COLUMN_WIDTH / 2;
  const right = left + TABLE_COLUMNS * TABLE_COLUMN_WIDTH;
  const top = TABLE_TOP - TABLE_ROW_HEIGHT / 2;
  const segments: Segment[] = [];
  for (let row = 0; row <= TABLE_ROWS; row += 1) {
    const y = top + row * TABLE_ROW_HEIGHT;
    segments.push([
      [left, y],
      [right, y],
    ]);
  }
  segments.push(
    [
      [left, top],
      [left, top + TABLE_ROWS * TABLE_ROW_HEIGHT],
    ],
    [
      [right, top],
      [right, top + TABLE_ROWS * TABLE_ROW_HEIGHT],
    ],
  );
  return segments;
}

const CHART_LEFT = columnCenter(3) - 90;
const CHART_RIGHT = columnCenter(3) + 90;
const CHART_TOP = 50;

/** Stage 4: the rows read as a scatter with a positive trend (deterministic jitter). */
function chartPoints(): Point[] {
  const points: Point[] = [];
  for (let index = 0; index < DOT_COUNT; index += 1) {
    const u = (index * 37) % DOT_COUNT / DOT_COUNT;
    const noise = Math.sin(index * 12.9898) * 0.5 + Math.sin(index * 4.1414) * 0.35;
    const v = Math.min(0.98, Math.max(0.02, u * 0.8 + 0.1 + noise * 0.14));
    points.push([CHART_LEFT + u * (CHART_RIGHT - CHART_LEFT), GROUND - v * (GROUND - CHART_TOP)]);
  }
  return points;
}

const TREND: Segment = [
  [CHART_LEFT, GROUND - 0.1 * (GROUND - CHART_TOP)],
  [CHART_RIGHT, GROUND - 0.9 * (GROUND - CHART_TOP)],
];

function SegmentLines({ segments, className }: { segments: Segment[]; className: string }) {
  return (
    <g className={className}>
      {segments.map(([a, b]) => (
        <line key={`${a[0]},${a[1]},${b[0]},${b[1]}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
      ))}
    </g>
  );
}

function px(value: number): string {
  return `${value.toFixed(1)}px`;
}

export default function PathDrawing() {
  const stages = [
    sampleSegments(buildingSegments(), DOT_COUNT),
    sampleSegments(bimSegments(), DOT_COUNT),
    tablePoints(),
    chartPoints(),
  ];

  return (
    <svg
      className="path__drawing"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="Points drawing a house, then the same points as BIM floor slabs, then as a table, then as a scatter chart with a trend line."
    >
      <SegmentLines segments={buildingSegments()} className="path__ghost" />
      <SegmentLines segments={bimSegments()} className="path__ghost" />
      <SegmentLines segments={tableSegments()} className="path__ghost" />
      <g className="path__axes">
        <line x1={CHART_LEFT} y1={GROUND} x2={CHART_RIGHT} y2={GROUND} />
        <line x1={CHART_LEFT} y1={GROUND} x2={CHART_LEFT} y2={CHART_TOP - 10} />
      </g>
      <line className="path__trend" x1={TREND[0][0]} y1={TREND[0][1]} x2={TREND[1][0]} y2={TREND[1][1]} />
      <g className="path__dots">
        {stages[0].map((_, index) => {
          const style = {
            "--i": index,
            ...Object.fromEntries(
              stages.flatMap((stage, stageIndex) => [
                [`--x${stageIndex}`, px(stage[index][0])],
                [`--y${stageIndex}`, px(stage[index][1])],
              ]),
            ),
          } as CSSProperties;
          return <circle key={index} className="path__dot" r={3.2} style={style} />;
        })}
      </g>
    </svg>
  );
}
