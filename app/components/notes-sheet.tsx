import { PROFILE } from "@/lib/profile";
import type { Sheet } from "@/lib/sheets";

import { SheetNumberCell, TitleBlock, TitleCell, TitleValue } from "./title-block";

export const NOTES_SHEET_NUMBER = "A-901";

/** About sheet as general notes, plus superseded (archived) work and contact. */
export default function NotesSheet({ archived }: { archived: Sheet[] }) {
  return (
    <section className="sheet" id="notes" aria-labelledby="notes-title">
      <div className="sheet__inner sheet__inner--auto">
        <div className="sheet__field">
          <h2 className="section-title" id="notes-title">
            General notes
          </h2>
          <ol className="notes">
            {PROFILE.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ol>

          {archived.length > 0 && (
            <>
              <h3 className="superseded__title">
                Superseded drawings
              </h3>
              <ul className="stack-list superseded__list">
                {archived.map((sheet) => (
                  <li key={sheet.project.slug}>
                    <a href={sheet.project.links.repo ?? sheet.project.links.live}>
                      {sheet.project.title}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <aside className="sheet__side" id="contact" aria-label="Contact">
          <TitleBlock label="Contact title block">
            <TitleCell label="Email">
              <TitleValue>
                <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
              </TitleValue>
            </TitleCell>
            <TitleCell label="Elsewhere">
              <span className="title-block__links">
                <a href={PROFILE.links.linkedin} target="_blank" rel="noopener noreferrer">
                  LinkedIn / CV
                </a>
                <a href={PROFILE.links.github} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              </span>
            </TitleCell>
            <TitleCell label="Tools">
              <ul className="stack-list title-block__value">
                {PROFILE.stack.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </TitleCell>
            <SheetNumberCell number={NOTES_SHEET_NUMBER} />
          </TitleBlock>
        </aside>
      </div>
    </section>
  );
}
