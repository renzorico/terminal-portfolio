# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: recruiters and hiring managers filling Data Analyst and Data Scientist roles (and roles in between). They arrive from a CV or LinkedIn link, scan for under a minute, and decide whether Renzo is worth an interview. Secondary: technical interviewers who open a project to judge depth (data handling, modelling, evaluation, deployment).

## Product Purpose

A personal portfolio that supports Renzo Rico's job search. It shows real, deployed data work and makes the case that he can take public data from source to a tool people use. Success: a recruiter leaves knowing his angle, has seen at least one featured project, and has a way to contact him or open his LinkedIn.

## Positioning

Public-interest data. Renzo works on data that helps people understand public life: elections and voting, law and legislation, cities, geopolitics. The projects are evidence, not decoration: a live Colombian voter-alignment quiz, Colombian legislation versioned as code, a London civic atlas, an NLP study of 8,000+ UN speeches. He takes messy public sources to deployed tools, end to end. Background: trained as an architect, originally from Colombia, based in Barcelona.

## Operating Context

- Visitors come from a CV, LinkedIn or a direct link, often on a phone.
- Project content is data: one JSON file per project in `content/projects/`, validated by `lib/project-schema.ts`.
- A weekly curator agent (planned) proposes new or updated project files through a pull request that Renzo merges. The site must render any number of projects in any tier without manual layout work.
- Deployed on Vercel.

## Capabilities and Constraints

- Project tiers: `featured`, `standard`, `archive`. Categories: `ai-systems`, `ml`, `analysis`, `data-engineering`, `product`.
- Every metric carries a source string. The site must not show claims that are not in the content files.
- CV: no general CV exists yet. The CV link points to LinkedIn for now; a general PDF may later live at `public/cv.pdf`.
- Teaching at Le Wagon (Data Analytics, Data Science, Data Engineering) appears as one line in About only. Projects lead; he presents as a practitioner.
- Undecided: custom domain (bought, not yet connected).

## Brand Commitments

- Name: Renzo Rico.
- Voice: first person, direct, concrete. No hype words.
- The terminal/CLI aesthetic is retired. Visitor feedback found it hard to follow.

## Evidence on Hand

- Seven project entries in `content/projects/` with problem, data, approach, challenge, result, stack and links.
- Live links: nobotestuvoto.vercel.app, the-london-bible.netlify.app, speeches-at-un.streamlit.app, wimbledon2026.streamlit.app, renzorico.github.io/bjj-universe.
- Contact: GitHub (renzorico), LinkedIn (in/renzorico), email.
- No testimonials, employers' logos, press or photos on hand. Do not invent them.

## Product Principles

1. The work is the argument. Show projects, with their results and links, before talking about Renzo.
2. Scannable in a minute. A recruiter gets angle, proof and contact without scrolling far or clicking.
3. Every claim is traceable to a content file and, through it, to a repo.
4. Content-driven by default. Layout never depends on a specific project existing.

## Accessibility & Inclusion

WCAG 2.2 AA. Readable on mobile. Respect reduced motion.
