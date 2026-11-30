/** Owner details shown on the site. Edited by hand, never by the curator agent. */
export const PROFILE = {
  name: "Renzo Rico",
  role: "Data Scientist",
  location: "Barcelona",
  /** Cover intro, in reading order. Written in Renzo's voice: keep his phrasing when editing. */
  intro: [
    "Architect turned data scientist. I take public data (laws, elections, cities) from the raw source to something people can actually use... and I really enjoy the last step, drawing it.",
    "Every dot here is a real record from one of my projects (go on, push them around).",
  ],
  lookingFor: "A Data Scientist or Data Analyst role where the job is to build things and ship them.",
  email: "renzorico10@gmail.com",
  links: {
    linkedin: "https://linkedin.com/in/renzorico",
    github: "https://github.com/renzorico",
  },
  /**
   * The path from architecture to data, listed under the cover hero. Facts from the
   * vault profile (AI/Profile/About me.md); keep them to what a CV can back.
   */
  path: [
    { years: "2014–2020", title: "Architecture", detail: "Bachelor's, Universidad del Norte. Master's in Construction Management, La Salle, Ramon Llull University" },
    { years: "2022–2023", title: "BIM", detail: "BIM modeler at BAC Engineering / SOCOTEC, Barcelona" },
    { years: "2023", title: "Data", detail: "Le Wagon Data Science & AI bootcamp" },
    { years: "2023–now", title: "Data science", detail: "Freelance data scientist. Teaching data at Le Wagon, 63 batches so far" },
  ],
  /** General notes on the last sheet, in reading order. */
  notes: [
    "From Colombia, living in Barcelona. A lot of what I build is about Colombian and Spanish public life (elections, laws, housing), because those are the questions I actually have.",
    "I like starting at the messy end: a source nobody has cleaned, a format nobody has parsed... and then carrying it all the way to something deployed.",
    "Every number on this site has a source next to it. If a project has a hole in its data, the sheet says so.",
    "I prefer local models when I can (cost + privacy), so a lot of the AI work here runs on my laptop.",
  ],
  stack: ["Python", "SQL", "pandas", "scikit-learn", "XGBoost", "LLMs", "Ollama", "GeoPandas", "BigQuery", "Next.js"],
} as const;
