/** Owner details shown on the site. Edited by hand, never by the curator agent. */
export const PROFILE = {
  name: "Renzo Rico",
  role: "Data Scientist",
  location: "Barcelona",
  positioning:
    "I take public data (laws, elections, speeches, cities) from the raw source to a tool people can use.",
  email: "renzorico10@gmail.com",
  links: {
    linkedin: "https://linkedin.com/in/renzorico",
    github: "https://github.com/renzorico",
  },
  /** General notes on the About sheet, in reading order. */
  notes: [
    "Trained as an architect. Both fields reward the same habit: think in systems and care about the parts nobody sees.",
    "Originally from Colombia, based in Barcelona. A lot of my work is about Colombian public life: its elections and its laws.",
    "I start at the messy end: a source nobody has cleaned, a format nobody has parsed. Then I carry it through to something deployed.",
    "I also teach data analytics, data science and data engineering at Le Wagon.",
    "Looking for a Data Analyst or Data Scientist role where the job is to build things and ship them.",
  ],
  stack: ["Python", "SQL", "pandas", "scikit-learn", "XGBoost", "LLMs", "NLP", "GeoPandas", "BigQuery", "Next.js"],
} as const;
