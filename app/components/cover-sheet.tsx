import type { CSSProperties } from "react";

import { PROFILE } from "@/lib/profile";
import { DISCIPLINES, formatDate, type Sheet } from "@/lib/sheets";

import { SheetNumberCell, TitleBlock, TitleCell, TitleValue } from "./title-block";

export const COVER_SHEET_NUMBER = "A-001";

/**
 * Cover sheet, one screen: the name set large, one line on who, and the
 * featured work as a typographic index (number, title, discipline) that
 * jumps to each sheet. Scheduled work closes the list in one line. Contact
 * sits in the title block.
 */
export default function CoverSheet({
  sheets,
  lastRun,
}: {
  sheets: Sheet[];
  /** Date and size of the curator's latest review, when there is one. */
  lastRun: { date: string; repos: number } | null;
}) {
  const featured = sheets.filter((sheet) => sheet.project.tier === "featured");
  const scheduled = sheets.filter((sheet) => sheet.project.tier === "standard");

  return (
    <section className="sheet cover" id="about" aria-labelledby="cover-name">
      <div className="sheet__inner">
        <div className="sheet__field cover__field">
          <h1 className="cover__name" id="cover-name">
            {PROFILE.name}
          </h1>
          <p className="cover__line">
            <strong>{PROFILE.role}.</strong> {PROFILE.intro}
          </p>

          <nav className="cover__index" id="index" aria-label="Featured projects">
            <ol className="work" style={{ "--rows": Math.ceil(featured.length / 2) } as CSSProperties}>
              {featured.map((sheet) => (
                <li
                  key={sheet.project.slug}
                  className="work__row"
                  style={{ "--discipline": DISCIPLINES[sheet.project.category].color } as CSSProperties}
                >
                  <a className="work__link" href={`#${sheet.project.slug}`}>
                    <span className="work__number">{sheet.number}</span>
                    <span className="work__title">{sheet.project.title}</span>
                    {sheet.project.headline && (
                      <span className="work__figure" title={sheet.project.headline.label}>
                        {sheet.project.headline.value}
                      </span>
                    )}
                    <span className="work__discipline">
                      {DISCIPLINES[sheet.project.category].label}
                      {sheet.recency && <span className="work__recent"> · {sheet.recency.toLowerCase()}</span>}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
            {scheduled.length > 0 && (
              <p className="work__more">
                <a href="#schedule">More projects</a>:{" "}
                {scheduled.map((sheet) => sheet.project.title).join(", ")}
              </p>
            )}
          </nav>
        </div>

        <aside className="sheet__side" aria-label="Contact">
          <TitleBlock label="Cover sheet title block">
            <TitleCell label="Contact">
              <div className="title-block__actions">
                <a className="button button--solid" href={`mailto:${PROFILE.email}`}>
                  Email me
                </a>
                <a
                  className="button button--line"
                  href={PROFILE.links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn
                </a>
              </div>
            </TitleCell>
            <TitleCell label="Looking for">
              <TitleValue>{PROFILE.lookingFor}</TitleValue>
            </TitleCell>
            <TitleCell label="Based in">
              <TitleValue>{PROFILE.location}. Open to remote in Europe.</TitleValue>
            </TitleCell>
            <TitleCell label="This site">
              <TitleValue>
                Updates itself. Every Monday, AI agents on my laptop review my GitHub and propose changes, and I
                approve them. <a href="#updates">How it works</a>
              </TitleValue>
            </TitleCell>
            {lastRun && (
              <TitleCell label="Last review" className="title-block__stamp">
                <span className="stamp__date">{formatDate(lastRun.date)}</span>
                <span className="stamp__note">{lastRun.repos} repos read by the agents</span>
              </TitleCell>
            )}
            <SheetNumberCell number={COVER_SHEET_NUMBER} />
          </TitleBlock>
        </aside>
      </div>
    </section>
  );
}
