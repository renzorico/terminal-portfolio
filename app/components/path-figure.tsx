"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

/**
 * Makes the cover drawing scrubbable. It plays once on load (CSS); the
 * slider or a stage button then pauses every dot's animation at a point in
 * its timeline (negative animation-delay), so dragging moves the points
 * between house, BIM, table and chart.
 */

/** Timeline positions (0 to 1) where each stage is fully formed; they match the holds in `@keyframes path-morph`. */
const STAGE_POSITIONS = [0.07, 0.38, 0.66, 0.97];

interface Stage {
  years: string;
  title: string;
  detail: string;
}

function stageAt(position: number): number {
  let nearest = 0;
  STAGE_POSITIONS.forEach((stagePosition, index) => {
    if (Math.abs(stagePosition - position) < Math.abs(STAGE_POSITIONS[nearest] - position)) nearest = index;
  });
  return nearest;
}

export default function PathFigure({ stages, children }: { stages: readonly Stage[]; children: ReactNode }) {
  const [position, setPosition] = useState<number | null>(null);
  const scrubbing = position !== null;
  const current = scrubbing ? stageAt(position) : null;
  const style = { "--scrub": position ?? 1 } as CSSProperties;

  return (
    <figure className={`path${scrubbing ? " path--scrub" : ""}`} style={style}>
      {children}
      <label className="path__control">
        <span className="path__control-label">Drag through the years</span>
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round((position ?? 1) * 1000)}
          onChange={(event) => setPosition(Number(event.target.value) / 1000)}
          aria-valuetext={stages[stageAt(position ?? 1)].title}
        />
      </label>
      <figcaption>
        <ol className="path__stages">
          {stages.map((stage, index) => (
            <li key={stage.title} className={`path__stage${current === index ? " path__stage--current" : ""}`}>
              <button type="button" className="path__stage-button" onClick={() => setPosition(STAGE_POSITIONS[index])}>
                <span className="path__years">{stage.years}</span>
                <span className="path__title">{stage.title}</span>
              </button>
              <span className="path__detail">{stage.detail}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
