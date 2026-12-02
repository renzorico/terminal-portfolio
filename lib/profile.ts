/** Owner details shown on the site. Edited by hand, never by the curator agent. */
export const PROFILE = {
  name: "Renzo Rico",
  role: "Data Scientist",
  location: "Barcelona",
  /** Cover line, in Renzo's voice: keep his phrasing when editing. */
  intro:
    "Architect turned data scientist. I take public data from the raw source to something people can actually use... and I really enjoy the last step, drawing it.",
  lookingFor: "A Data Scientist or Data Analyst role where the job is to build things and ship them.",
  email: "renzorico10@gmail.com",
  links: {
    linkedin: "https://linkedin.com/in/renzorico",
    github: "https://github.com/renzorico",
  },
  /**
   * The path from architecture to data, on the notes sheet. Facts from the
   * vault profile (AI/Profile/About me.md); keep them to what a CV can back.
   */
  path: [
    { years: "2014–2018", what: "Bachelor of Architecture", where: "Universidad del Norte, Colombia" },
    {
      years: "2018–2020",
      what: "Master's in Construction Management & Sustainability",
      where: "La Salle, Ramon Llull University, Barcelona",
    },
    { years: "2022–2023", what: "BIM modeler", where: "BAC Engineering / SOCOTEC, Barcelona" },
    { years: "2023", what: "Data Science & AI bootcamp", where: "Le Wagon, Barcelona" },
    { years: "2023–now", what: "Freelance data scientist, and teaching data at Le Wagon (63 batches)", where: "Barcelona and online" },
  ],
  /** General notes on the last sheet, in reading order. */
  notes: [
    "From Colombia, living in Barcelona. Most of what I build starts from a social or political question: who gets to vote well informed, who can afford to live where.",
    "I like starting at the messy end, a source nobody has cleaned, and carrying it all the way to something deployed.",
    "Every number here has a source. If a project has a hole in its data, the sheet says so.",
  ],
  stack: ["Python", "SQL", "pandas", "scikit-learn", "XGBoost", "LLMs", "Ollama", "GeoPandas", "BigQuery", "Next.js"],
} as const;
