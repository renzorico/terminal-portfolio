---
name: Renzo Rico, Data Scientist
description: A portfolio of public-data work drawn as an architect's sheet set.
colors:
  drafting-white: "#fbfbf9"
  sheet-ink: "#141414"
  graphite: "#46463f"
  revision-red: "#d62718"
typography:
  display:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(3rem, 7vw, 5.25rem)"
    fontWeight: 300
    lineHeight: 0.92
    letterSpacing: "-0.035em"
  display-strong:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(3rem, 7vw, 5.25rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 88"
  headline:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2.4rem, 5.6vw, 4.5rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 85"
  title:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 85"
  sheet-number:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(40px, 3.4vw, 48px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 85"
  measure:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 85"
  lead:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(19px, 1.7vw, 23px)"
    fontWeight: 400
    lineHeight: 1.4
  body:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "'tnum' 1"
  value:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.35
  label:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    letterSpacing: "0.14em"
    fontVariation: "'wdth' 80"
rounded:
  none: "0"
  keynote: "50%"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "24px"
  space-6: "32px"
  space-7: "48px"
  sheet-gutter: "clamp(12px, 2.2vw, 28px)"
  sheet-pad: "clamp(20px, 4vw, 56px)"
components:
  button-solid:
    backgroundColor: "{colors.sheet-ink}"
    textColor: "{colors.drafting-white}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "48px"
    typography: "{typography.value}"
  button-solid-hover:
    backgroundColor: "{colors.drafting-white}"
    textColor: "{colors.sheet-ink}"
  button-line:
    backgroundColor: "{colors.drafting-white}"
    textColor: "{colors.sheet-ink}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "48px"
  button-line-hover:
    backgroundColor: "{colors.sheet-ink}"
    textColor: "{colors.drafting-white}"
  filter:
    backgroundColor: "{colors.drafting-white}"
    textColor: "{colors.sheet-ink}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "40px"
  filter-active:
    backgroundColor: "{colors.sheet-ink}"
    textColor: "{colors.drafting-white}"
  title-block-cell:
    backgroundColor: "{colors.drafting-white}"
    textColor: "{colors.sheet-ink}"
    padding: "10px 16px"
  keynote-tag:
    textColor: "{colors.sheet-ink}"
    rounded: "{rounded.keynote}"
    size: "28px"
  revision-note:
    textColor: "{colors.revision-red}"
---

# Design System: Renzo Rico, Data Scientist

## Overview

**Creative North Star: "The Drawing Set"**

The site is an architect's sheet set for public-data work. Every section is a sheet: a double-ruled frame around a drawing field, with a title block down the right edge that closes on a large sheet number. The cover sheet carries the name, the positioning line and a drawing index. Each featured project gets a full sheet. The rest sit in a schedule of drawings, and archived work is listed as superseded. The world gets its authority from drafting conventions, not decoration: rules, tables, numbered keynotes, sourced measurements and revision marks.

The page is flat, monochrome and dense the way a drawing set is dense: one paper ground, one ink and one red. Hierarchy comes from Archivo's weight and width axes and from rule weight (2px for frames and table heads, 1px for every other division). Nothing floats, nothing is rounded except the keynote circles, and nothing casts a shadow.

Content drives the layout. Projects come from `content/projects/*.json`, and the `tier` field picks the drawing type: `featured` gets a full sheet (A-1xx), `standard` gets an expandable schedule row (A-2xx) and `archive` goes to the superseded list on the notes sheet (A-9xx). Sheet numbers come from tier and order. A revision cloud appears automatically on any entry whose `updatedAt` falls within the last 14 days. No component depends on a particular project existing.

**Key Characteristics:**
- Double-ruled sheet frames (2px outer, 7px gap, 1px inner) around every major section.
- A title block on the right that always ends in a large sheet number in its bottom cell.
- One typeface (Archivo) across weights 300 to 800 and widths 80 to 100, with tabular figures everywhere.
- Revision red appears only on content-driven revision marks and on the keyboard focus ring.
- Tier-driven layout: the content file decides the sheet type, never a hand-placed composition.

## Colors

A drafting palette: warm-neutral paper, near-black ink, one softer graphite for secondary text and a single revision red.

### Primary
- **Revision Red** (revision-red): the revision cloud stroke, the delta triangle, the "Revised <date>" note and the date cell of recent rows in the revision table. It also draws the 2px focus outline. It appears only when a content entry was updated within the last 14 days, or when the keyboard is focused.

### Neutral
- **Drafting White** (drafting-white): the page ground, header strip ground, inverted text on solid buttons and active filters. Also the `theme-color`.
- **Sheet Ink** (sheet-ink): all body and display text, every rule and frame, solid button fills, the text-selection highlight and the scrollbar thumb.
- **Graphite** (graphite): title-block labels, table meta columns (discipline, status), one-line summaries in schedule rows, measurement sources, section ledes, stack-list separators and the footer.

### Named Rules
**The Revision Rule.** Red means "changed within the revision window" (14 days, `REVISION_WINDOW_DAYS` in `lib/sheets.ts`). Never use it for emphasis, links, buttons, categories or status. The keyboard focus ring is its only non-revision use.

**The One Ink Rule.** Divisions, frames, tables and buttons share one ink. Hierarchy comes from rule weight (2px vs 1px) and type weight, never from extra greys or tints. The single exception is the 8% ink wash on filter hover.

**The Pen Rule.** Each featured sheet is drawn with one colored pen (`--pen`, set from the entry's `drawing.pen`, see `lib/drawing.ts`). The pen colors that sheet's schematic detail, keynote circles, measurement values, sheet number, inner frame and drawing-title rule (5px pen over a 1px ink hairline under the title), plus a 10px swatch beside the sheet number in the drawing index. The drawing field is washed with 7% of the pen, like colored drafting stock, while the title block stays white paper. The outer frame, body text and buttons stay in ink. This is the one sanctioned exception to the Flat Sheet Rule's ban on tinted panels. Every pen keeps at least 5:1 contrast on paper, and no pen sits near revision red.

### Schematic details
Each featured sheet carries one drawing between the summary and the keynotes: an authored SVG motif (`distribution`, `commit-graph`, `dot-map`, `diff`, `block-plan`, `corpus`, `ballot`, `timeline`) drawn in the pen, with ink baselines. Shapes are seeded from the slug, so two sheets sharing a motif differ. A split-circle detail callout (detail 1 over the sheet number), the motif title and "Schematic, not to scale" caption it. The drawings carry no numbers: they are illustrations, never data. Where scroll-driven animations are supported, the drawing is plotted left to right as it scrolls into view (clip-path wipe; static under reduced motion). At 640px and below it keeps a 132px height and crops its sides (`preserveAspectRatio` slice; ballot anchors right). Entries without a `drawing` fall back to a default per category.

## Typography

**Display Font:** Archivo (variable, `wdth` axis loaded via next/font), with Helvetica Neue, Arial, sans-serif fallback.
**Body Font:** Archivo.
**Label Font:** Archivo at `wdth` 80, tracked uppercase.

**Character:** One grotesque used the way a drafter uses lettering: light and wide for the cover name, heavy and slightly condensed (`wdth` 85 to 88) for titles and numbers, narrow tracked caps for title-block labels. Tabular figures are on for the whole body (`font-variant-numeric: tabular-nums`), so dates, sheet numbers and measurements align in columns.

### Hierarchy
- **Display** (300, clamp 3rem to 5.25rem, line-height 0.92): the cover name. The role sits directly under it in **Display Strong** (800, `wdth` 88), stacked as one heading.
- **Headline** (800, `wdth` 85, clamp 2.4rem to 4.5rem, line-height 0.95): featured project titles at the top of a full sheet.
- **Title** (800, `wdth` 85, clamp 2rem to 3rem, line-height 1): sheet titles such as "Schedule of drawings" and "General notes".
- **Sheet Number** (800, `wdth` 85, 40 to 48px): the closing cell of every title block.
- **Measure** (800, `wdth` 85, 28px): metric values in the measurement schedule.
- **Lead** (400, 19 to 23px, line-height 1.4, max 36 to 48ch): the cover positioning line and project summaries.
- **Body** (400, 17px, line-height 1.55): running text. Keynote text is 16px and capped at 62ch. General notes are 18px and capped at 68ch.
- **Value** (600, 16px, line-height 1.35): title-block cell values. Also the weight of buttons (700, 15 to 16px).
- **Label** (500, 11px, `wdth` 80, 0.14em tracking, uppercase, graphite): title-block cell labels, table column heads and table captions inside the title block.

### Named Rules
**The Lettering Rule.** Tracked uppercase belongs to title-block labels and column heads only. Labels name a cell or column that holds a value. They are never placed above a heading as decoration.

**The Width Axis Rule.** Use condensed widths (`wdth` 80 to 88) only at weight 700 or above, or for labels. Light display stays at full width.

## Layout

The page is a vertical stack of sheets inside a sticky header strip. Each sheet has a `sheet-gutter` margin (12 to 28px), a 2px ink frame, 7px of padding and a 1px inner frame. Inside, a two-column grid holds the drawing field (fluid) and the side column (280 to 380px). The side column is separated by a 1px rule and holds stacked title blocks. The last title block grows to fill the column, so the sheet number always lands in the bottom-right corner. The drawing field uses `sheet-pad` (20 to 56px) horizontally and 20 to 44px vertically.

Spacing uses a fixed 4px-based scale (4, 8, 12, 16, 24, 32, 48). Tables use 9px cell padding on the index and 6px on the revision table. Keynotes sit on a two-column grid with 32px row and 48px column gaps, capped at 1040px. The Result keynote spans both columns.

Schedule rows use a five-track grid: sheet number (88px), title and discipline, one-line summary, status (120px) and a 28px plus/minus toggle. When a row opens, its body is indented to the title column.

Responsive behavior:
- At 960px and below, sheets collapse to one column: the side column moves under the field, and its rule changes from left to top. Schedule rows collapse to number, title and toggle, with summary and status stacked under the title.
- At 760px and below, keynotes go to one column and the header strip hides its section links, leaving only the name and "Email me".
- At 640px and below, the drawing index drops its discipline column and uses a fixed table layout.

## Elevation & Depth

The system has no elevation. It uses no shadows, no tonal layering and no blur. Depth is drawing depth: a 2px outer frame plus a 1px inner frame marks a sheet, 2px rules mark table heads and list tops, and 1px rules mark everything else. The sticky header strip is set apart only by its paper ground and a 1px bottom rule.

### Named Rules
**The Flat Sheet Rule.** Paper does not lift. Express structure with rule weight and the double frame, never with `box-shadow`, gradients or tinted panels.

## Shapes

Every rectangle has square corners: buttons, filters, frames, title-block cells and table rules. Keynote numbers are the one round form. They sit in 28px circles with a 1.5px ink stroke, as on a drawing's keynote legend. The revision cloud is a scalloped red outline drawn as a CSS `border-image` (a 36px SVG tile sliced at 12px, edges set to `round` so only whole scallops repeat). It sits 14 to 16px outside the marked text. The delta is a solid red triangle (12px wide, 10px tall). The schedule toggle is a drawn plus: two 2px ink bars, and the vertical bar collapses to make a minus.

## Components

### Buttons
Square ink blocks set in bold lettering.
- **Shape:** square corners (0), 2px ink border, minimum 48px tall (40px in the header strip), 24px horizontal padding (16px in the strip). Text is 16px/700 (15px in the strip).
- **Solid:** ink fill with paper text. Used for the primary contact action ("Email me").
- **Line:** paper fill with ink text and the same 2px border. Used for the secondary action ("LinkedIn / CV").
- **Hover / Focus:** solid and line invert in 160ms on `cubic-bezier(0.16, 1, 0.3, 1)`. Focus is a 2px revision-red outline with a 3px offset, shared by every focusable element.

### Chips (Discipline filters)
- **Style:** square, 1px ink border, transparent ground, 15px/600, 40px tall. Each filter ends with a count at weight 400.
- **State:** `aria-pressed="true"` fills with ink and paper text. Hover adds an 8% ink wash. The filters render only when more than one discipline is present.

### Cards / Containers (Sheets and title blocks)
- **Corner Style:** square.
- **Background:** drafting white only.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** each sheet has a 2px outer frame and a 1px inner frame. Title-block cells are divided by 1px top rules. Paired cells are split by a 1px vertical rule.
- **Internal Padding:** 10px by 16px per title-block cell. Each cell holds a label and a value.

### Navigation
- **Header strip:** sticky, paper ground, 1px bottom rule. The name is bold on the left. On the right: plain 15px section links that underline on hover, then a solid "Email me" button. Below 760px only the name and the button remain.
- **Links:** inherit ink color, 1px underline at 0.2em offset. Table and title-block links are undecorated and underline on hover.

### Cover and the dot hero (signature)
A-001 is about Renzo, in his own words. Behind the whole top of the cover sits one canvas with 12,500 dots. They start scattered, draw an axonometric house (architecture), then rearrange into real data from the projects, each scene saying what one dot is: Barcelona's 145,397 street trees (1 dot ≈ 12 trees, by planting year), 11,737 Airbnb listings (1 dot = 1 listing, by minimum-stay band), 71,553 Colombian laws stacked by year (1 dot = 6 laws), 171 countries as hex clouds by 2025 regime, and 2,442 listening hours as a stream (1 dot = 12 minutes). Dots stream across the sheet, behind the words, and settle in the frame on the right; the cursor clears a round hole through them. Scenes autoplay every 6.5s while on screen (a progress rule under the active scene), and clicking one stops autoplay. Under reduced motion scenes switch instantly with no autoplay or cursor effect. Data comes from `scripts/build_hero_scenes.py`, which reads each project repo and writes compact binaries to `public/hero/` (about 60 KB per scene). The career path (Architecture, BIM, Data, Data science) follows as a four-column list.

### Real-data charts
A featured entry with a `chart` (columns, bars or line; every chart names its source, like a metric) shows that chart instead of its schematic motif. Highlighted points are full pen and carry their value; the rest are pen at 38% on paper. The chart lays out at its real pixel width (ResizeObserver), so labels stay 13 to 15px on phones; bars move their labels above the bar when they would take over 42% of the width, and adjacent highlights on crowded columns join into one label ("31–32"). Pointer or arrow keys read any value in an ink tooltip. Marks grow in (columns from the baseline, bars from the left, the line draws itself) when a chart below the fold scrolls into view; charts already on screen, no-JS renders and reduced motion are simply drawn. Each chart also renders a visually hidden data table.

### How this site updates itself (A-002)
The proof sheet, right after the cover, drawn in the teal pen. It reads only what the curator agent commits: the newest `content/runs/*.json` and `content/evals/latest.json` (validated in `lib/curator.ts`; a broken file fails the build). It shows the agent graph as seven nodes (scout, analyst, judge, writer, fact-checker, publisher, then Renzo in a solid ink block), each with this run's model, time and calls, and a dot running along the top rules from node to node. Below: the run's decisions with a ten-dot score per repo, then the evals against 40 hand labels, including the weak numbers, with a confusion matrix drawn as one dot per repo. Before a first run it shows a one-line empty state.

### Drawing Index
Moved to its own sheet, A-003, with the revision table in its side column.
The cover sheet's table of contents. Columns: Sheet, Drawing, Discipline, Status, under a 2px ink head rule. Each row has a 1px ink rule, the sheet number in bold, and the title as a link to that sheet's anchor. Discipline and status are in graphite. Archive-tier entries are left out.

### Revision Mark (signature)
This marks any entry updated in the last 14 days, wherever its title appears: index row, featured sheet title, and the red date in the revision table. A scalloped red cloud wraps the title, followed by a red delta and "Revised <date>" (13px/700). On load the cloud draws left to right in 1100ms with a 400ms delay. Under reduced motion it is shown already drawn. The cloud lives in CSS, so it ships in server HTML without measurement.

### Keynotes
A project's case study as numbered keynotes: Problem, Data, Approach, Hardest part, Result. Each keynote has a circled number, a 16px bold term and 16px body text. The Result keynote spans the full width at 19px/600, so it reads as the conclusion.

### Measurement Schedule
A single-column table in the title block. Each row shows the value in Measure type, a 14px/600 label and a 12px graphite "Source: …" line. It renders nothing when a project has no metrics, because every number must carry its source.

### Schedule of Drawings
Standard-tier projects as `<details>` rows under a 2px top rule. A row opens to show its keynotes plus a 1px-framed title block. Opening a link to `#slug` opens that row.

## Do's and Don'ts

### Do:
- **Do** frame every major section as a sheet: 2px ink outer frame, 7px gap, 1px inner frame, and a title block that ends in its sheet number.
- **Do** let `tier` in the content file choose the drawing type (featured sheet, schedule row, superseded list), and derive sheet numbers from tier and order (A-1xx, A-2xx, A-9xx).
- **Do** reserve revision red (#d62718) for entries updated within the 14-day window, plus the focus ring.
- **Do** keep tabular figures on, so dates, sheet numbers and measurements align.
- **Do** show every measurement with its source line, and drop the measurement table entirely when there are no metrics.

### Don't:
- **Don't** add drop shadows, gradients, tinted panels or floating cards. Depth is rule weight and the double frame.
- **Don't** round rectangular corners. The circle belongs only to keynote numbers.
- **Don't** use red for emphasis, links, categories, status or calls to action.
- **Don't** put tracked uppercase labels above headings as eyebrows. Labels name title-block cells and table columns only.
- **Don't** bring back the terminal/CLI look (monospace prompts, green-on-black). PRODUCT.md retires it.
