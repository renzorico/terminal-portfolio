import { PROFILE } from "@/lib/profile";
import { DISCIPLINES, STATUS_LABELS, formatDate, type Sheet } from "@/lib/sheets";

import RevisionMark, { RevisionNote } from "./revision-mark";
import { SheetNumberCell, TitleBlock, TitleCell, TitleValue } from "./title-block";

export const COVER_SHEET_NUMBER = "A-001";
const REVISION_TABLE_ROWS = 3;

/** The latest updates, newest first, as a drawing revision table. */
function RevisionTable({ sheets }: { sheets: Sheet[] }) {
  const latest = [...sheets]
    .sort((first, second) => second.project.updatedAt.localeCompare(first.project.updatedAt))
    .slice(0, REVISION_TABLE_ROWS);

  return (
    <table className="revision-table">
      <caption className="label">Revisions</caption>
      <tbody>
        {latest.map((sheet) => (
          <tr
            key={sheet.project.slug}
            className={sheet.isRevised ? "revision-table__recent" : undefined}
          >
            <td>{formatDate(sheet.project.updatedAt)}</td>
            <td>
              <a href={`#${sheet.project.slug}`}>{sheet.project.title}</a>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Cover sheet: who, the angle, the drawing index, and the contact title block. */
export default function CoverSheet({ sheets, issuedOn }: { sheets: Sheet[]; issuedOn: string }) {
  const indexed = sheets.filter((sheet) => sheet.project.tier !== "archive");

  return (
    <section className="sheet" id="index" aria-labelledby="cover-name">
      <div className="sheet__inner">
        <div className="sheet__field">
          <h1 className="cover__name" id="cover-name">
            {PROFILE.name}
            <strong>{PROFILE.role}</strong>
          </h1>
          <p className="cover__positioning">{PROFILE.positioning}</p>

          <div className="cover__index">
            <table className="index-table">
              <caption>Drawing index</caption>
              <thead>
                <tr>
                  <th scope="col" className="label">Sheet</th>
                  <th scope="col" className="label">Drawing</th>
                  <th scope="col" className="label index-table__discipline">Discipline</th>
                  <th scope="col" className="label">Status</th>
                </tr>
              </thead>
              <tbody>
                {indexed.map((sheet) => {
                  const link = <a href={`#${sheet.project.slug}`}>{sheet.project.title}</a>;
                  return (
                    <tr key={sheet.project.slug}>
                      <td>{sheet.number}</td>
                      <td>
                        {sheet.isRevised ? (
                          <span className="index-table__latest">
                            <RevisionMark>{link}</RevisionMark>
                            <RevisionNote date={formatDate(sheet.project.updatedAt)} />
                          </span>
                        ) : (
                          link
                        )}
                      </td>
                      <td className="index-table__meta index-table__discipline">
                        {DISCIPLINES[sheet.project.category].label}
                      </td>
                      <td className="index-table__meta">{STATUS_LABELS[sheet.project.status]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="sheet__side" aria-label="Contact and revisions">
          <RevisionTable sheets={indexed} />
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
                  LinkedIn / CV
                </a>
              </div>
            </TitleCell>
            <TitleCell label="Project">
              <TitleValue>Portfolio of public-data work</TitleValue>
            </TitleCell>
            <TitleCell label="Drawn by">
              <TitleValue>
                {PROFILE.name}, {PROFILE.location}
              </TitleValue>
            </TitleCell>
            <TitleCell label="Issued">
              <TitleValue>{issuedOn}. Revised weekly.</TitleValue>
            </TitleCell>
            <SheetNumberCell number={COVER_SHEET_NUMBER} />
          </TitleBlock>
        </aside>
      </div>
    </section>
  );
}
