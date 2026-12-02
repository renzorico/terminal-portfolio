"use client";

import { useState } from "react";

/**
 * The evals' confusion matrix, one dot per hand-labelled repo. Rows are the
 * tier I gave a repo, columns the tier the agents gave it, so the diagonal is
 * agreement. Hovering or focusing a cell lists the repos in it.
 */

interface Row {
  repo: string;
  expected: string;
  predicted: string;
}

const LABELS: Record<string, string> = {
  featured: "Featured",
  standard: "More",
  archive: "Older",
  skip: "Skip",
};

export default function ConfusionExplorer({ labels, rows }: { labels: string[]; rows: Row[] }) {
  const [cell, setCell] = useState<[string, string] | null>(null);
  const inCell = cell ? rows.filter((row) => row.expected === cell[0] && row.predicted === cell[1]) : [];

  return (
    <div className="matrix">
      <table className="matrix__table">
        <caption className="matrix__caption">
          Rows: the tier I gave each repo. Columns: the tier the agents gave it. On the diagonal, we agree.
        </caption>
        <thead>
          <tr>
            <td />
            {labels.map((label) => (
              <th key={label} scope="col">
                {LABELS[label] ?? label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((expected) => (
            <tr key={expected}>
              <th scope="row">{LABELS[expected] ?? expected}</th>
              {labels.map((predicted) => {
                const count = rows.filter((row) => row.expected === expected && row.predicted === predicted).length;
                const active = cell?.[0] === expected && cell?.[1] === predicted;
                return (
                  <td key={predicted}>
                    <button
                      type="button"
                      className={`matrix__cell${expected === predicted ? " matrix__cell--hit" : ""}${active ? " matrix__cell--active" : ""}`}
                      aria-label={`${count} repos: I said ${expected}, the agents said ${predicted}`}
                      onMouseEnter={() => setCell([expected, predicted])}
                      onFocus={() => setCell([expected, predicted])}
                      onClick={() => setCell([expected, predicted])}
                    >
                      <span className="matrix__count">{count}</span>
                      {Array.from({ length: count }, (_, index) => (
                        <span key={index} className="matrix__dot" style={{ animationDelay: `${index * 40}ms` }} />
                      ))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="matrix__readout" aria-live="polite">
        {cell
          ? inCell.length > 0
            ? `I said ${LABELS[cell[0]]}, the agents said ${LABELS[cell[1]]}: ${inCell.map((row) => row.repo.replace(/^renzorico\//, "")).join(", ")}`
            : `No repos where I said ${LABELS[cell[0]]} and the agents said ${LABELS[cell[1]]}.`
          : "Point at a cell to see which repos are in it."}
      </p>
    </div>
  );
}
