import type { CSSProperties } from "react";

import { resolveDrawing } from "@/lib/drawing";
import { formatDate, type Sheet } from "@/lib/sheets";

import Keynotes from "./keynotes";
import ProjectChart from "./project-chart";
import ProjectFacts from "./project-facts";
import RevisionMark, { RevisionNote } from "./revision-mark";
import SheetDrawing from "./sheet-drawing";

/**
 * A full sheet for one featured project. The sheet is drawn in the project's
 * pen (`--pen`), which colors its schematic detail, keynote figures,
 * measurements and sheet number. Frames, text and rules stay in ink.
 */
export default function ProjectSheet({ sheet }: { sheet: Sheet }) {
  const { project } = sheet;
  const headingId = `${project.slug}-title`;
  const drawing = resolveDrawing(project);
  const penStyle = { "--pen": drawing.color } as CSSProperties;
  const title = (
    <h2 className="project__title" id={headingId}>
      {project.title}
    </h2>
  );

  return (
    <section
      className="sheet sheet--pen"
      id={project.slug}
      aria-labelledby={headingId}
      style={penStyle}
    >
      <div className="sheet__inner sheet__inner--auto">
        <div className="sheet__field">
          <div className="project__header">
            {sheet.isRevised ? <RevisionMark>{title}</RevisionMark> : title}
            {sheet.isRevised && <RevisionNote date={formatDate(project.updatedAt)} />}
          </div>
          <p className="project__summary">{project.summary}</p>
          {project.chart ? (
            <div className="detail detail--chart">
              <ProjectChart chart={project.chart} label={project.title} />
            </div>
          ) : (
            <figure className="detail">
              <SheetDrawing motif={drawing.motif} slug={project.slug} />
              <figcaption className="detail__caption">
                <span className="detail__tag" aria-hidden="true">
                  <span>1</span>
                  <span>{sheet.number}</span>
                </span>
                <span className="detail__title">{drawing.title}</span>
                <span className="detail__scale">Schematic, not to scale</span>
              </figcaption>
            </figure>
          )}
          <Keynotes project={project} />
        </div>
        <aside className="sheet__side" aria-label={`${project.title}: details`}>
          <ProjectFacts sheet={sheet} />
        </aside>
      </div>
    </section>
  );
}
