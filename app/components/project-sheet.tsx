import { formatDate, type Sheet } from "@/lib/sheets";

import Keynotes from "./keynotes";
import ProjectFacts from "./project-facts";
import RevisionMark, { RevisionNote } from "./revision-mark";

/** A full sheet for one featured project. */
export default function ProjectSheet({ sheet }: { sheet: Sheet }) {
  const { project } = sheet;
  const headingId = `${project.slug}-title`;
  const title = (
    <h2 className="project__title" id={headingId}>
      {project.title}
    </h2>
  );

  return (
    <section className="sheet" id={project.slug} aria-labelledby={headingId}>
      <div className="sheet__inner sheet__inner--auto">
        <div className="sheet__field">
          <div className="project__header">
            {sheet.isRevised ? <RevisionMark>{title}</RevisionMark> : title}
            {sheet.isRevised && <RevisionNote date={formatDate(project.updatedAt)} />}
          </div>
          <p className="project__summary">{project.summary}</p>
          <Keynotes project={project} />
        </div>
        <aside className="sheet__side" aria-label={`${project.title}: details`}>
          <ProjectFacts sheet={sheet} />
        </aside>
      </div>
    </section>
  );
}
