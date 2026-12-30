import { z } from "zod";

export const names = ["projects", "wiki", "log", "research"] as const;
export type Collection = (typeof names)[number];
export const categories = [
  "Deep Dive",
  "Build Log",
  "Opinion",
  "Postmortem",
] as const;
export const researchTypes = [
  "Papers",
  "Preprints",
  "Whitepapers / PoCs",
  "Datasets & Tools",
] as const;
const webUrl = z
  .string()
  .url()
  .regex(/^https?:\/\//i);
const localPath = z.string().regex(/^\/(?!\/)[^\\]*$/);
export const projectDestinationPattern = /^(?:\/(?!\/)[^\\]*|https:\/\/(?:genie3d|pinpoint)\.grumpypug\.dev\/)$/;
const date = z.coerce.date();
const common = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  draft: z.boolean().default(false),
  tldr: z.string().optional(),
  tags: z.array(z.string()).default([]),
  date: date.optional(),
  updatedDate: date.optional(),
  sourceUrl: webUrl.optional(),
  canonicalUrl: webUrl.optional(),
  sourceGuid: z.string().optional(),
});
const note = common.extend({ date, updated: date, version: z.string() });
export const schemas = {
  projects: common.extend({
    status: z.string(),
    stack: z.array(z.string()),
    action: z.string(),
    icon: z.string(),
    order: z.number(),
    thumbnail: localPath.optional(),
    destination: z.string().regex(projectDestinationPattern).optional(),
  }),
  wiki: note,
  log: note.extend({
    category: z.enum(categories),
    thumbnail: localPath.optional(),
  }),
  research: common.extend({
    year: z.number().int(),
    authors: z.array(z.string()).min(1),
    status: z.string(),
    venue: z.string(),
    type: z.enum(researchTypes),
    pdf: z.union([localPath, webUrl]).optional(),
    researchGate: webUrl.optional(),
    doi: z.string().optional(),
  }),
};
