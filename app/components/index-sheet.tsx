import type { CSSProperties } from "react";

import { resolveDrawing } from "@/lib/drawing";
import { DISCIPLINES, STATUS_LABELS, formatDate, type Sheet } from "@/lib/sheets";

import RevisionMark, { RevisionNote } from "./revision-mark";
import { SheetNumberCell, TitleBlock, TitleCell, TitleValue } from "./title-block";

export const INDEX_SHEET_NUMBER = "A-003";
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

/** Drawing index: every featured and scheduled project, with the latest revisions. */
export default function IndexSheet({ sheets, issuedOn }: { sheets: Sheet[]; issuedOn: string }) {
  const indexed = sheets.filter((sheet) => sheet.project.tier !== "archive");

  return (
    <section className="sheet" id="index" aria-labelledby="index-title">
      <div className="sheet__inner">
        <div className="sheet__field">
          <h2 className="section-title" id="index-title">
            Drawing index
          </h2>
          <div className="cover__index">
            <table className="index-table">
              <caption className="visually-hidden">Drawing index</caption>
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
                      <td>
                        {sheet.project.tier === "featured" && (
                          <span
                            className="index-table__pen"
                            style={{ "--pen": resolveDrawing(sheet.project).color } as CSSProperties}
                            aria-hidden="true"
                          />
                        )}
                        {sheet.number}
                      </td>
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

        <aside className="sheet__side" aria-label="Revisions">
          <RevisionTable sheets={indexed} />
          <TitleBlock label="Index title block">
            <TitleCell label="Issued">
              <TitleValue>{issuedOn}. Revised weekly.</TitleValue>
            </TitleCell>
            <SheetNumberCell number={INDEX_SHEET_NUMBER} />
          </TitleBlock>
        </aside>
      </div>
    </section>
  );
}
