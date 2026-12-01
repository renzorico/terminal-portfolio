# Renzo Rico: portfolio

Personal portfolio for Data Analyst / Data Scientist applications, designed as an architect's drawing set. Next.js, one statically prerendered page, deployed on Vercel.

## Run

```bash
npm install
npm run dev
```

## How content works

Every project is one JSON file in `content/projects/<slug>.json`, validated at build time against `lib/project-schema.ts` (zod). An invalid file fails the build.

| Field | Meaning |
|---|---|
| `tier` | `featured` gets a full sheet, `standard` goes in the schedule, `archive` is listed as superseded |
| `category` | `ai-systems`, `ml`, `analysis`, `data-engineering`, `product` (drives the schedule filters) |
| `order` | sort order within a tier |
| `metrics[].source` | where the number comes from; required so every claim is traceable |
| `source` | `manual` or `agent` (shown as "Drawn by") |

Owner details (name, links, about notes) live in `lib/profile.ts`.

## Layout

| File | Role |
|---|---|
| `app/page.tsx` | composes the sheets |
| `app/components/cover-sheet.tsx` | name, positioning, drawing index, contact title block |
| `app/components/project-sheet.tsx` | one full sheet per featured project |
| `app/components/drawing-schedule.tsx` | filterable, expandable list of standard projects |
| `app/components/notes-sheet.tsx` | about (general notes), archived work, contact |
| `lib/sheets.ts` | sheet numbers, disciplines, revision marks |

Projects updated in the last 14 days get a red revision cloud; the newest entry is always clouded on the index.

## Design records

- `PRODUCT.md`: audience, positioning and product constraints
- `DESIGN.md`: the visual system

## Cover hero data

The dots on the cover are real records from the project repos. Rebuild them after a project's data changes (needs the GitHub CLI, logged in, because one source repo is private):

```bash
python3 scripts/build_hero_scenes.py
```

It writes one binary per scene plus `manifest.json` to `public/hero/`.
