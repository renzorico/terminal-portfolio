import { getProjects } from "@/lib/content";
import { getLatestEval, getRuns } from "@/lib/curator";
import { PROFILE } from "@/lib/profile";
import { formatDate, toSheets } from "@/lib/sheets";

import CoverSheet from "./components/cover-sheet";
import IndexSheet from "./components/index-sheet";
import DrawingSchedule from "./components/drawing-schedule";
import NotesSheet from "./components/notes-sheet";
import ProjectSheet from "./components/project-sheet";
import UpdatesSheet from "./components/updates-sheet";

export default function Home() {
  // Static page: "today" is the build date, and the site rebuilds on every merged update.
  // PORTFOLIO_TODAY (YYYY-MM-DD) pins it for previews and visual checks of revision marks.
  const today = process.env.PORTFOLIO_TODAY
    ? new Date(`${process.env.PORTFOLIO_TODAY}T00:00:00Z`)
    : new Date();
  const sheets = toSheets(getProjects(), today);
  const featured = sheets.filter((sheet) => sheet.project.tier === "featured");
  const standard = sheets.filter((sheet) => sheet.project.tier === "standard");
  const archived = sheets.filter((sheet) => sheet.project.tier === "archive");
  const issuedOn = formatDate(today.toISOString().slice(0, 10));

  return (
    <>
      <a className="visually-hidden" href="#main">
        Skip to content
      </a>
      <header className="strip">
        <a className="strip__name" href="#about">
          {PROFILE.name}
        </a>
        <nav className="strip__nav" aria-label="Sections">
          <a className="strip__section-link" href="#index">
            Index
          </a>
          <a className="strip__section-link" href="#updates">
            How it updates
          </a>
          {standard.length > 0 && (
            <a className="strip__section-link" href="#schedule">
              More projects
            </a>
          )}
          <a className="strip__section-link" href="#notes">
            Notes
          </a>
          <a className="button button--solid" href={`mailto:${PROFILE.email}`}>
            Email me
          </a>
        </nav>
      </header>

      <main id="main">
        <CoverSheet />
        <UpdatesSheet runs={getRuns()} evaluation={getLatestEval()} />
        <IndexSheet sheets={sheets} issuedOn={issuedOn} />
        {featured.map((sheet) => (
          <ProjectSheet key={sheet.project.slug} sheet={sheet} />
        ))}
        <DrawingSchedule sheets={standard} />
        <NotesSheet archived={archived} />
      </main>

      <footer className="footer">
        <span>
          {PROFILE.name} · {PROFILE.location}
        </span>
      </footer>
    </>
  );
}
