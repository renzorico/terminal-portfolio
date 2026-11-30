"use client";

import { useEffect, useState } from "react";

import type { ProjectCategory } from "@/lib/project-schema";
import { DISCIPLINES, STATUS_LABELS, type Sheet } from "@/lib/sheets";

import Keynotes from "./keynotes";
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

  // Index links point at #slug; open that row so the link lands on content.
  useEffect(() => {
    const openFromHash = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      const row = slug ? document.getElementById(slug)?.querySelector("details") : null;
      if (!row) return;
      setFilter(ALL);
      row.open = true;
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  if (sheets.length === 0) return null;

  return (
    <section className="sheet" id="schedule" aria-labelledby="schedule-title">
      <div className="sheet__inner sheet__inner--auto sheet__inner--single">
        <div className="sheet__field">
          <h2 className="section-title" id="schedule-title">
            Schedule of drawings
          </h2>
          <p className="section-lede">
            More projects. Open a row to read the full case.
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
                  className="filter"
                  aria-pressed={filter === category}
                  onClick={() => setFilter(category)}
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
              <li key={sheet.project.slug} id={sheet.project.slug}>
                <details className="drawing">
                  <summary className="drawing__summary">
                    <span className="drawing__number">{sheet.number}</span>
                    <span>
                      <span className="drawing__title">{sheet.project.title}</span>
                      <span className="label drawing__discipline">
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
                    <Keynotes project={sheet.project} />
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
