import { DISCIPLINES, STATUS_LABELS, formatDate, type Sheet } from "@/lib/sheets";

import { SheetNumberCell, TitleBlock, TitleCell, TitlePair, TitleValue } from "./title-block";

/** Measurements with their sources, as a schedule. Renders nothing without metrics. */
/** With a headline above it, the schedule keeps only its first measurement so the title block fits one screen. */
function MeasurementSchedule({ sheet, compact }: { sheet: Sheet; compact: boolean }) {
  const metrics = compact ? sheet.project.metrics.slice(0, 1) : sheet.project.metrics;
  if (metrics.length === 0) return null;

  return (
    <table className="schedule-table">
      <caption className="label">Measurements</caption>
      <tbody>
        {metrics.map((metric) => (
          <tr key={metric.label}>
            <td>
              <span className="schedule-table__value">{metric.value}</span>
              <span className="schedule-table__label">{metric.label}</span>
              <span className="schedule-table__source">Source: {metric.source}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Title block for one project: measurements, role, stack, discipline, status, and the way in, bottom right above the sheet number. */
export default function ProjectFacts({ sheet, showHeadline = true }: { sheet: Sheet; showHeadline?: boolean }) {
  const { project } = sheet;
  return (
    <TitleBlock label={`${project.title} details`}>
      {showHeadline && project.headline && (
        <TitleCell label="Headline" className="title-block__headline">
          <span className="headline__value">{project.headline.value}</span>
          <span className="headline__label">{project.headline.label}</span>
          <span className="schedule-table__source">Source: {project.headline.source}</span>
        </TitleCell>
      )}
      <MeasurementSchedule sheet={sheet} compact={showHeadline && Boolean(project.headline)} />
      <TitleCell label="Role">
        <TitleValue>{project.role}</TitleValue>
      </TitleCell>
      <TitleCell label="Stack">
        <ul className="stack-list title-block__value">
          {project.stack.map((tool) => (
            <li key={tool}>{tool}</li>
          ))}
        </ul>
      </TitleCell>
      <TitlePair>
        <TitleCell label="Discipline">
          <TitleValue>{DISCIPLINES[project.category].label}</TitleValue>
        </TitleCell>
        <TitleCell label="Status">
          <TitleValue>{STATUS_LABELS[project.status]}</TitleValue>
        </TitleCell>
      </TitlePair>
      <TitlePair className="title-block__provenance">
        <TitleCell label="Updated">
          <TitleValue>{formatDate(project.updatedAt)}</TitleValue>
        </TitleCell>
        <TitleCell label="Drawn by">
          <TitleValue>{project.source === "agent" ? "Curator agent" : "R. Rico"}</TitleValue>
        </TitleCell>
      </TitlePair>
      <TitleCell label="Open" className="title-block__open">
        <span className="open-links">
          {project.links.live && (
            <a className="button button--solid open-link" href={project.links.live} target="_blank" rel="noopener noreferrer">
              Visit the live site
            </a>
          )}
          {project.links.repo && (
            <a
              className={`button ${project.links.live ? "button--line" : "button--solid"} open-link`}
              href={project.links.repo}
              target="_blank"
              rel="noopener noreferrer"
            >
              Read the code
            </a>
          )}
        </span>
      </TitleCell>
      <SheetNumberCell number={sheet.number} />
    </TitleBlock>
  );
}
