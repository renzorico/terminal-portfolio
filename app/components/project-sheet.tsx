import type { CSSProperties } from "react";

import { penColor } from "@/lib/drawing";
import { contrastRatio, getShot, usableAccent } from "@/lib/shots";
import type { Sheet } from "@/lib/sheets";

import ProjectFacts from "./project-facts";
import Story from "./story";

/**
 * A full sheet for one featured project, one screen tall. Its colours come
 * from the project itself: the ground and ink of its live site's screenshot,
 * and the site's most vivid colour as the accent (the project's pen when the
 * site has none that reads). The screenshot, when there is one, is the
 * sheet's drawing; without one the headline number takes its place.
 */
const PAPER = "#fbfbf9";
const MIN_ACCENT_CONTRAST = 3;
const MIN_TEXT_CONTRAST = 4.5;

export default function ProjectSheet({ sheet }: { sheet: Sheet }) {
  const { project } = sheet;
  const headingId = `${project.slug}-title`;
  const shot = getShot(project.slug);
  const pen = penColor(project);
  const href = project.links.live ?? project.links.repo;
  const accent = shot ? usableAccent(shot.theme, pen) : pen;
  // The title block stays paper, so it keeps an accent that reads on paper.
  const sideAccent = contrastRatio(accent, PAPER) >= MIN_ACCENT_CONTRAST ? accent : pen;
  // Small text needs 4.5:1; when the accent can't reach it on the ground, small text uses the ink.
  const ground = shot?.theme.ground ?? PAPER;
  const textAccent = contrastRatio(accent, ground) >= MIN_TEXT_CONTRAST ? accent : (shot?.theme.ink ?? "#141414");
  const style = {
    "--pen": accent,
    "--side-pen": sideAccent,
    "--pen-text": textAccent,
    ...(shot && {
      "--ground": shot.theme.ground,
      "--sheet-ink": shot.theme.ink,
      "--focus": shot.theme.focus ?? "50% 0%",
      "--zoom": shot.theme.zoom ?? 1,
    }),
  } as CSSProperties;

  return (
    <section
      className={`sheet sheet--pen project${shot ? " project--shot" : " project--poster"}`}
      id={project.slug}
      aria-labelledby={headingId}
      style={style}
    >
      <div className="sheet__inner sheet__inner--auto">
        <div className="sheet__field project__field">
          <div className="project__visual">
            {shot ? (
              <a
                className="screen"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${project.title} in a new tab`}
              >
                {/* Plain <img>: the capture is already a sized WebP; next/image would add a client wrapper for no gain. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="screen__image" src={shot.src} alt={`The ${project.title} site`} width={1440} height={900} loading="lazy" />
              </a>
            ) : (
              <p className="poster">
                <span className="poster__value">{project.headline?.value ?? project.title}</span>
                {project.headline && <span className="poster__label">{project.headline.label}</span>}
                {project.headline && <span className="poster__source">Source: {project.headline.source}</span>}
              </p>
            )}
          </div>

          <header className="project__header">
            <h2 className="project__title" id={headingId}>
              {project.title}
            </h2>
            {sheet.recency && <p className="project__recency">{sheet.recency}</p>}
          </header>
          <p className="project__summary">{project.summary}</p>
          <Story project={project} />
        </div>
        <aside className="sheet__side" aria-label={`${project.title}: details`}>
          <ProjectFacts sheet={sheet} showHeadline={Boolean(shot)} />
        </aside>
      </div>
    </section>
  );
}
