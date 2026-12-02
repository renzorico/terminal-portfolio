import type { Project } from "@/lib/project-schema";

/** The project's own story: two or three short sections, each with a heading written for this project. */
export default function Story({ project }: { project: Project }) {
  return (
    <div className="story">
      {project.story.map((section) => (
        <section key={section.heading} className="story__section">
          <h3 className="story__heading">{section.heading}</h3>
          <p className="story__text">{section.text}</p>
        </section>
      ))}
    </div>
  );
}
