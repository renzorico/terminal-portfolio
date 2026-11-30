import { PROFILE } from "@/lib/profile";

import PathDrawing from "./path-drawing";
import PathFigure from "./path-figure";
import { SheetNumberCell, TitleBlock, TitleCell, TitleValue } from "./title-block";

export const COVER_SHEET_NUMBER = "A-001";

/**
 * Cover sheet: who, in Renzo's words, and the drawing that explains the
 * drawing set (architecture to BIM to data). Contact sits in the title block.
 */
export default function CoverSheet() {
  return (
    <section className="sheet cover" id="about" aria-labelledby="cover-name">
      <div className="sheet__inner">
        <div className="sheet__field">
          <h1 className="cover__name" id="cover-name">
            {PROFILE.name}
            <strong>{PROFILE.role}</strong>
          </h1>
          <div className="cover__intro">
            {PROFILE.intro.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>

          <PathFigure stages={PROFILE.path}>
            <PathDrawing />
          </PathFigure>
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
                  LinkedIn / CV
                </a>
              </div>
            </TitleCell>
            <TitleCell label="Looking for">
              <TitleValue>{PROFILE.lookingFor}</TitleValue>
            </TitleCell>
            <TitleCell label="Based in">
              <TitleValue>{PROFILE.location}. Open to remote in Europe.</TitleValue>
            </TitleCell>
            <TitleCell label="Drawn by">
              <TitleValue>{PROFILE.name}</TitleValue>
            </TitleCell>
            <SheetNumberCell number={COVER_SHEET_NUMBER} />
          </TitleBlock>
        </aside>
      </div>
    </section>
  );
}
