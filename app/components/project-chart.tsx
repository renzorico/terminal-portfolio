"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { ProjectChart as ChartSpec } from "@/lib/project-schema";

/**
 * A sheet's real-data chart: columns, horizontal bars or a line, drawn in the
 * sheet's pen. Highlighted points are full pen and carry their value; the rest
 * sit at a lighter tint. Pointer or arrow keys read any point. The marks grow
 * in once the chart scrolls into view; without JS (or under reduced motion)
 * the chart is simply drawn.
 */

/** Charts lay out at their real pixel width, so text stays 13-15px on every screen. */
const DEFAULT_WIDTH = 960;
const MIN_WIDTH = 300;
const NARROW = 600;
const MARGIN = { top: 34, right: 12, bottom: 40, left: 64 };
const BAR_ROW = 34;
const PX_PER_X_LABEL = 78;
const PX_PER_LABEL_CHAR = 8.2;
const MAX_BAR_LABEL_SHARE = 0.42;
const GRID_LINES = 4;
/** Below this many px per point, neighbouring labels would collide. */
const CROWDED_STEP = 44;

const NUMBER = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

function formatValue(value: number, unit?: string): string {
  if (unit === "%") return `${NUMBER.format(value)}%`;
  return unit ? `${NUMBER.format(value)} ${unit}` : NUMBER.format(value);
}

/** A round axis maximum: 1, 2 or 5 times a power of ten, at or above the data max. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((factor) => factor * power >= value) ?? 10;
  return step * power;
}

interface Geometry {
  height: number;
  /** Center of each point along the category axis, and its value end. */
  anchors: { x: number; y: number }[];
}

function useDrawOnView(ref: React.RefObject<SVGSVGElement | null>) {
  const [state, setState] = useState<"static" | "waiting" | "drawn">("static");
  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight * 0.85) return;
    // Hide only charts that are below the fold, so nothing visible ever blinks.
    setState("waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("drawn");
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return state;
}

function useWidth(ref: React.RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(MIN_WIDTH, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

export default function ProjectChart({ chart, label }: { chart: ChartSpec; label: string }) {
  const figureRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const WIDTH = useWidth(figureRef);
  const HEIGHT = WIDTH < NARROW ? 240 : 320;
  const titleId = useId();
  const drawState = useDrawOnView(svgRef);
  const [active, setActive] = useState<number | null>(null);

  const { kind, points, unit, highlight } = chart;
  const highlighted = new Set(highlight);
  const max = niceMax(Math.max(...points.map((point) => point.value)));
  const isBars = kind === "bars";
  const labelWidth = Math.max(...points.map((point) => point.label.length)) * PX_PER_LABEL_CHAR + 16;
  // Bars whose labels would take too much width put the label above the bar instead.
  const stacked = isBars && labelWidth > WIDTH * MAX_BAR_LABEL_SHARE;
  const rowHeight = stacked ? BAR_ROW + 20 : BAR_ROW;
  const height = isBars ? MARGIN.top + points.length * rowHeight + 8 : HEIGHT;
  const left = isBars ? (stacked ? 0 : labelWidth) : MARGIN.left;
  // Bars keep room on the right for their value labels.
  const right = isBars ? 96 : MARGIN.right;
  const plotWidth = WIDTH - left - right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const baseline = MARGIN.top + plotHeight;

  const step = plotWidth / (kind === "line" ? Math.max(points.length - 1, 1) : points.length);
  const geometry: Geometry = {
    height,
    anchors: points.map((point, index) => {
      if (isBars) {
        return {
          x: left + (point.value / max) * plotWidth,
          y: MARGIN.top + index * rowHeight + rowHeight - BAR_ROW / 2,
        };
      }
      const x = kind === "line" ? left + index * step : left + index * step + step / 2;
      return { x, y: baseline - (point.value / max) * plotHeight };
    }),
  };

  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(3, Math.floor(plotWidth / PX_PER_X_LABEL))));
  const highlightIndexes = points.flatMap((point, index) => (highlighted.has(point.label) ? [index] : []));
  // Regular ticks give way to highlighted labels nearby, so labels never collide.
  const showXLabel = (index: number) =>
    highlighted.has(points[index].label) ||
    ((index % labelEvery === 0 || index === points.length - 1) &&
      highlightIndexes.every((highlightIndex) => Math.abs(highlightIndex - index) >= Math.ceil(labelEvery * 0.75)));

  function pick(event: PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const scale = WIDTH / box.width;
    const x = (event.clientX - box.left) * scale;
    const y = (event.clientY - box.top) * scale;
    let nearest = 0;
    let best = Infinity;
    geometry.anchors.forEach((anchor, index) => {
      const distance = isBars ? Math.abs(anchor.y - y) : Math.abs(anchor.x - x);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    setActive(nearest);
  }

  function onKey(event: KeyboardEvent<SVGSVGElement>) {
    const forward = isBars ? "ArrowDown" : "ArrowRight";
    const back = isBars ? "ArrowUp" : "ArrowLeft";
    if (event.key !== forward && event.key !== back) return;
    event.preventDefault();
    setActive((current) => {
      const start = current ?? (event.key === forward ? -1 : points.length);
      return Math.min(points.length - 1, Math.max(0, start + (event.key === forward ? 1 : -1)));
    });
  }

  const grid = Array.from({ length: GRID_LINES + 1 }, (_, index) => (max / GRID_LINES) * index);
  const activePoint = active === null ? null : points[active];
  const activeAnchor = active === null ? null : geometry.anchors[active];

  return (
    <figure ref={figureRef} className="chart" data-state={drawState}>
      <svg
        ref={svgRef}
        className="chart__svg"
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-labelledby={titleId}
        tabIndex={0}
        onPointerMove={pick}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        <title id={titleId}>{`${label}: ${chart.title}. Use the arrow keys to read each value.`}</title>

        {!isBars &&
          grid.map((value) => {
            const y = baseline - (value / max) * plotHeight;
            return (
              <g key={value} className="chart__grid">
                <line x1={left} x2={WIDTH - right} y1={y} y2={y} />
                <text x={left - 10} y={y + 4} textAnchor="end">
                  {formatValue(value, unit === "%" ? "%" : undefined)}
                </text>
              </g>
            );
          })}

        {kind === "columns" &&
          points.map((point, index) => {
            const { x, y } = geometry.anchors[index];
            const width = Math.max(step * 0.72, 1.5);
            return (
              <rect
                key={point.label}
                className={`chart__mark${highlighted.has(point.label) ? " chart__mark--hi" : ""}${active === index ? " chart__mark--active" : ""}`}
                style={{ transitionDelay: `${Math.min(index * 18, 700)}ms` }}
                x={x - width / 2}
                y={y}
                width={width}
                height={baseline - y}
              />
            );
          })}

        {kind === "line" && (
          <>
            <path
              className="chart__area"
              d={`M${geometry.anchors[0].x} ${baseline} ${geometry.anchors.map(({ x, y }) => `L${x} ${y}`).join(" ")} L${geometry.anchors[geometry.anchors.length - 1].x} ${baseline} Z`}
            />
            <path
              className="chart__line"
              pathLength={1}
              d={geometry.anchors.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(" ")}
            />
          </>
        )}

        {isBars &&
          points.map((point, index) => {
            const { x, y } = geometry.anchors[index];
            return (
              <g key={point.label} className={`chart__row${active === index ? " chart__row--active" : ""}`}>
                <text
                  className="chart__row-label"
                  x={stacked ? 0 : left - 10}
                  y={stacked ? y - BAR_ROW * 0.32 - 6 : y + 5}
                  textAnchor={stacked ? "start" : "end"}
                >
                  {point.label}
                </text>
                <rect
                  className={`chart__mark chart__mark--bar${highlighted.has(point.label) ? " chart__mark--hi" : ""}`}
                  style={{ transitionDelay: `${index * 60}ms` }}
                  x={left}
                  y={y - BAR_ROW * 0.32}
                  width={Math.max(x - left, 1.5)}
                  height={BAR_ROW * 0.64}
                />
                <text className="chart__row-value" x={x + 8} y={y + 5}>
                  {formatValue(point.value, unit)}
                </text>
              </g>
            );
          })}

        {!isBars && (
          <line className="chart__baseline" x1={left} x2={WIDTH - right} y1={baseline} y2={baseline} />
        )}

        {!isBars &&
          points.map((point, index) => {
            if (!showXLabel(index)) return null;
            // Narrow charts join a run of two adjacent highlights into one label ("31–32").
            const isHighlight = highlighted.has(point.label);
            const next = points[index + 1];
            const joinsNext = isHighlight && step < CROWDED_STEP && next && highlighted.has(next.label);
            const joinedByPrevious =
              isHighlight && step < CROWDED_STEP && index > 0 && highlighted.has(points[index - 1].label);
            if (joinedByPrevious) return null;
            const x = joinsNext ? (geometry.anchors[index].x + geometry.anchors[index + 1].x) / 2 : geometry.anchors[index].x;
            return (
              <text
                key={point.label}
                className={`chart__x${isHighlight ? " chart__x--hi" : ""}`}
                x={x}
                y={baseline + 22}
                textAnchor="middle"
              >
                {joinsNext ? `${point.label}–${next.label}` : point.label}
              </text>
            );
          })}

        {!isBars &&
          points.map((point, index) => {
            if (!highlighted.has(point.label)) return null;
            const { x, y } = geometry.anchors[index];
            // Neighbouring highlights split their labels left and right instead of stacking on each other.
            // On narrow charts the second one also steps up a line.
            const before = highlighted.has(points[index - 1]?.label ?? "");
            const after = highlighted.has(points[index + 1]?.label ?? "");
            const crowded = step < CROWDED_STEP;
            const anchor = crowded ? "middle" : after ? "end" : before ? "start" : "middle";
            const shift = crowded ? 0 : after ? 4 : before ? -4 : 0;
            const lift = crowded && before ? 20 : 0;
            return (
              <g key={point.label} className="chart__callout">
                {kind === "line" && <circle cx={x} cy={y} r={5} />}
                <text x={x + shift} y={y - 10 - lift} textAnchor={anchor}>
                  {formatValue(point.value, unit === "%" ? "%" : undefined)}
                </text>
              </g>
            );
          })}

        {activePoint && activeAnchor && !isBars && (
          <g className="chart__focus" pointerEvents="none">
            <line x1={activeAnchor.x} x2={activeAnchor.x} y1={MARGIN.top - 8} y2={baseline} />
            {kind === "line" && <circle cx={activeAnchor.x} cy={activeAnchor.y} r={6} />}
            <g
              transform={`translate(${Math.min(Math.max(activeAnchor.x, left + 90), WIDTH - right - 90)} ${MARGIN.top - 26})`}
            >
              <rect x={-88} y={-6} width={176} height={30} />
              <text x={0} y={14} textAnchor="middle">
                {`${activePoint.label}: ${formatValue(activePoint.value, unit)}`}
              </text>
            </g>
          </g>
        )}
      </svg>
      <figcaption className="chart__caption">
        <span className="chart__title">{chart.title}</span>
        <span className="chart__source">Source: {chart.source}</span>
        {chart.note && <span className="chart__note">{chart.note}</span>}
      </figcaption>
      <table className="visually-hidden">
        <caption>{chart.title}</caption>
        <tbody>
          {points.map((point) => (
            <tr key={point.label}>
              <th scope="row">{point.label}</th>
              <td>{formatValue(point.value, unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
