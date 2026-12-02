"use client";

import { useEffect, useState, type CSSProperties } from "react";

import type { ProjectCategory } from "@/lib/project-schema";
import { DISCIPLINES, STATUS_LABELS, type Sheet } from "@/lib/sheets";

import Story from "./story";
import ProjectFacts from "./project-facts";

const ALL = "all";
type Filter = ProjectCategory | typeof ALL;

/** Every non-featured, non-archived project as an expandable, filterable schedule. */
export default function DrawingSchedule({ sheets }: { sheets: Sheet[] }) {
  const [filter, setFilter] = useState<Filter>(ALL);

  const categories = (Object.keys(DISCIPLINES) as ProjectCategory[]).filter((category) =>
    sheets.some((sheet) => sheet.project.category === category),
  );
  const visible =
    filter === ALL ? sheets : sheets.filter((sheet) => sheet.project.category === filter);

  // Links point at #slug. Resolve the slug against the data (a filter may have
  // removed the row from the page), clear the filter, then open and focus the row
  // once it has rendered.
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    const fromHash = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      if (!sheets.some((sheet) => sheet.project.slug === slug)) return;
      setFilter(ALL);
      setTarget(slug);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [sheets]);

  useEffect(() => {
    if (!target) return;
    const row = document.getElementById(target)?.querySelector("details");
    if (!row) return;
    row.open = true;
    row.querySelector("summary")?.focus({ preventScroll: true });
    row.scrollIntoView({ block: "start" });
  }, [target, filter]);

  if (sheets.length === 0) return null;

  return (
    <section className="sheet" id="schedule" aria-labelledby="schedule-title">
      <div className="sheet__inner sheet__inner--auto sheet__inner--single">
        <div className="sheet__field">
          <h2 className="section-title" id="schedule-title">
            More projects
          </h2>
          <p className="section-lede">
            Smaller or older work that&apos;s still worth a look. Open a row for the story and the link.
          </p>

          {categories.length > 1 && (
            <div className="filters" role="group" aria-label="Filter by discipline">
              <button
                type="button"
                className="filter"
                aria-pressed={filter === ALL}
                onClick={() => setFilter(ALL)}
              >
                All<span className="filter__count">{sheets.length}</span>
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className="filter filter--discipline"
                  aria-pressed={filter === category}
                  onClick={() => setFilter(category)}
                  style={{ "--discipline": DISCIPLINES[category].color } as CSSProperties}
                >
                  {DISCIPLINES[category].label}
                  <span className="filter__count">
                    {sheets.filter((sheet) => sheet.project.category === category).length}
                  </span>
                </button>
              ))}
            </div>
          )}

          <ul className="drawing-list" aria-live="polite">
            {visible.map((sheet) => (
              <li
                key={sheet.project.slug}
                id={sheet.project.slug}
                style={{ "--discipline": DISCIPLINES[sheet.project.category].color } as CSSProperties}
              >
                <details className="drawing">
                  <summary className="drawing__summary">
                    <span className="drawing__number">{sheet.number}</span>
                    <span>
                      <span className="drawing__title">{sheet.project.title}</span>
                      <span className="drawing__discipline">
                        {DISCIPLINES[sheet.project.category].label}
                      </span>
                    </span>
                    <span className="drawing__oneline">{sheet.project.summary}</span>
                    <span className="drawing__status">
                      {STATUS_LABELS[sheet.project.status]}
                    </span>
                    <span className="drawing__toggle" aria-hidden="true" />
                  </summary>
                  <div className="drawing__body">
                    <Story project={sheet.project} />
                    <div className="drawing__aside">
                      <ProjectFacts sheet={sheet} />
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
