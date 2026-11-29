import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { ProjectSchema, type Project, type ProjectTier } from "./project-schema";

const PROJECTS_DIR = path.join(process.cwd(), "content", "projects");
const PROJECT_FILE_EXTENSION = ".json";

const TIER_RANK: Record<ProjectTier, number> = {
  featured: 0,
  standard: 1,
  archive: 2,
};

function parseProjectFile(fileName: string): Project {
  const filePath = path.join(PROJECTS_DIR, fileName);
  const raw: unknown = JSON.parse(readFileSync(filePath, "utf8"));
  const result = ProjectSchema.safeParse(raw);

  if (!result.success) {
    // Fail the build loudly: an invalid entry must never reach production.
    throw new Error(`Invalid project file ${fileName}:\n${result.error.toString()}`);
  }

  const expectedFileName = `${result.data.slug}${PROJECT_FILE_EXTENSION}`;
  if (fileName !== expectedFileName) {
    throw new Error(`Project file ${fileName} must be named ${expectedFileName}`);
  }

  return result.data;
}

/** All projects, validated, sorted by tier then order. Throws on any invalid file. */
export function getProjects(): Project[] {
  return readdirSync(PROJECTS_DIR)
    .filter((fileName) => fileName.endsWith(PROJECT_FILE_EXTENSION))
    .map(parseProjectFile)
    .sort(
      (first, second) =>
        TIER_RANK[first.tier] - TIER_RANK[second.tier] || first.order - second.order,
    );
}
