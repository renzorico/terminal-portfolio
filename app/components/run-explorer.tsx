"use client";

import { useState } from "react";

import type { CuratorDecision } from "@/lib/curator";
import { ACTION_LABELS, CRITERIA } from "@/lib/curator-rules";

/**
 * The last run's decisions, explorable: pick a repo on the left and the right
 * shows how the judge scored it on each criterion, and why that total gave it
 * its tier, what the agents did about it, and where it sits on the site today.
 * Private repos are filtered out on the server; only their count arrives here.
 */

export const TIER_LABELS: Record<string, string> = {
  featured: "Featured",
  standard: "More projects",
  archive: "Older work",
  skip: "Skipped",
};

function repoName(repo: string): string {
  return repo.replace(/^renzorico\//, "");
}

export interface PublicDecision extends CuratorDecision {
  /** Where the project sits on the site now, from the content files, or null when it isn't listed. */
  placement: string | null;
}

export default function RunExplorer({ decisions, hidden }: { decisions: PublicDecision[]; hidden: number }) {
  const visible = [...decisions].sort((first, second) => second.total - first.total);
  const [selected, setSelected] = useState(0);
  const decision = visible[selected];

  return (
    <div className="explorer">

      <div className="explorer__body">
        <div className="explorer__list">
          <ul aria-label="Repos the agents scored this week">
            {visible.map((item, index) => (
              <li key={item.repo}>
                <button
                  type="button"
                  className="repo-row"
                  aria-pressed={index === selected}
                  onClick={() => setSelected(index)}
                  onMouseEnter={() => setSelected(index)}
                  onFocus={() => setSelected(index)}
                >
                  <span className="repo-row__name">{repoName(item.repo)}</span>
                  <span className="repo-row__total">{item.total}/10</span>
                  <span className={`tier-chip tier--${item.tier}`}>{TIER_LABELS[item.tier] ?? item.tier}</span>
                </button>
              </li>
            ))}
          </ul>
          {hidden > 0 && (
            <p className="explorer__private">
              Plus {hidden} private repos: scored, never published, names kept off this page.
            </p>
          )}
        </div>

        {decision && (
          <div className="verdict" aria-live="polite">
            <p className="verdict__repo">{repoName(decision.repo)}</p>
            <ul className="criteria">
              {Object.entries(decision.scores).map(([key, criterion]) => (
                <li key={key} className="criteria__item">
                  <span className="criteria__name">{CRITERIA[key] ?? key}</span>
                  <span className="criteria__bar" aria-label={`${criterion.score} of ${criterion.max}`}>
                    {Array.from({ length: criterion.max }, (_, index) => (
                      <span
                        key={`${decision.repo}-${index}`}
                        className={index < criterion.score ? "criteria__cell criteria__cell--on" : "criteria__cell"}
                        style={{ animationDelay: `${index * 80}ms` }}
                      />
                    ))}
                  </span>
                  <span className="criteria__by">{criterion.by === "rule" ? "rule" : "model"}</span>
                  <span className="criteria__reason">{criterion.reason}</span>
                </li>
              ))}
            </ul>
            <p className="verdict__total">
              <span className={`tier-chip tier--${decision.tier}`}>{TIER_LABELS[decision.tier] ?? decision.tier}</span>{" "}
              {decision.reason}
            </p>
            <p className="verdict__outcome">
              Agents: {ACTION_LABELS[decision.action] ?? decision.action}. On the site now:{" "}
              {decision.placement ?? "not listed"}.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
