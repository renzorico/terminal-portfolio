import { PROFILE } from "@/lib/profile";

import DotField from "./dot-field";
import { SheetNumberCell, TitleBlock, TitleCell, TitleValue } from "./title-block";

export const COVER_SHEET_NUMBER = "A-001";

/**
 * Cover sheet: who, in Renzo's words, next to the dot hero (real data from
 * the projects), then the path from architecture to data. Contact sits in
 * the title block.
 */
export default function CoverSheet() {
  return (
    <section className="sheet cover" id="about" aria-labelledby="cover-name">
      <div className="sheet__inner">
        <div className="sheet__field">
          <DotField>
            <h1 className="cover__name" id="cover-name">
              {PROFILE.name}
              <strong>{PROFILE.role}</strong>
            </h1>
            <div className="cover__intro">
              {PROFILE.intro.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </DotField>

          <ol className="career" aria-label="From architecture to data">
            {PROFILE.path.map((stage) => (
              <li key={stage.title} className="career__stage">
                <span className="career__years">{stage.years}</span>
                <span className="career__title">{stage.title}</span>
                <span className="career__detail">{stage.detail}</span>
              </li>
            ))}
          </ol>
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
            <TitleCell label="Updated by">
              <TitleValue>
                AI agents on my laptop, every Monday. <a href="#updates">See how</a>
              </TitleValue>
            </TitleCell>
            <SheetNumberCell number={COVER_SHEET_NUMBER} />
          </TitleBlock>
        </aside>
      </div>
    </section>
  );
}
