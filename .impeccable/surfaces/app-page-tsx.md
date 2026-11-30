---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: []
---

# Home page: the drawing set

Scope: `/` (the whole portfolio is one page). Mode: Persuade. Recruiters decide in under a minute whether to contact Renzo.
Action: email or LinkedIn/CV, reachable from the first viewport. Proof: content/projects/*.json only.
Constraint: any number of projects in any tier must lay out with no manual design.

## Direction contract

THESIS: The portfolio is an architect's drawing set for public-data work: a cover sheet with a drawing index, one full sheet per featured project, a schedule for the rest. It refuses the hero-plus-card-grid portfolio.

OWN-WORLD: Drafting white (#fbfbf9) ground, black ink, hairline and 2px sheet borders, one revision red (#d62718) used only for recent changes and agent-drawn revisions. Archivo across widths: light display for the name, bold for titles, narrow tracked caps for title-block labels, tabular figures everywhere. Title blocks, sheet numbers, schedules, keynotes. No cards, no shadows, no radius.

STORY: Visitor reads name, role and angle, scans the sheet index, opens a featured sheet, sees problem-to-result as numbered keynotes and sourced measurements, then emails or opens LinkedIn.

FIRST VIEWPORT: Double-ruled sheet frame. Top left: "Renzo Rico" light, "Data Scientist" bold, ~6rem. Under it the positioning line. Middle left: the drawing index (sheet, drawing, discipline, status), every row a link. Bottom right: title block (project, drawn by, date, sheet A-001) holding Email and LinkedIn/CV. A red revision cloud marks the newest entry.

FORM: Architect's drawing set, position 1 of my grounded list (re-roll round 1). seed: 55fe07e104cdadf2

Signature interaction: revision clouds draw their stroke on load for entries updated in the last 14 days; reduced motion shows them drawn.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
