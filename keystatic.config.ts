import { config, collection, fields } from "@keystatic/core";
import { categories, researchTypes } from "./src/content/config";

const text = (label: string, required = false) =>
  fields.text({ label, validation: { isRequired: required } });
const list = (label: string) =>
  fields.array(text("Value", true), { label, itemLabel: (p) => p.value });
const date = (label: string, required = false) =>
  fields.date({ label, validation: { isRequired: required } });
const choice = (label: string, values: readonly string[]) =>
  fields.select({
    label,
    options: values.map((value) => ({ label: value, value })),
    defaultValue: values[0],
  });
const common = {
  title: fields.slug({
    name: { label: "Title", validation: { isRequired: true } },
  }),
  description: fields.text({
    label: "Description",
    multiline: true,
    validation: { isRequired: true },
  }),
  draft: fields.checkbox({ label: "Draft" }),
  tldr: fields.text({ label: "Two-sentence summary", multiline: true }),
  tags: list("Tags"),
  date: date("Published"),
  updatedDate: date("Last modified"),
  sourceUrl: text("Source URL"),
  canonicalUrl: text("Canonical URL"),
  sourceGuid: text("Source GUID"),
  body: fields.markdoc({ label: "Body", extension: "md" }),
};
const note = {
  date: date("Published", true),
  updated: date("Updated", true),
  version: text("Version", true),
};
const options = {
  slugField: "title" as const,
  format: { contentField: "body" },
  entryLayout: "content" as const,
};
export default config({
  storage: { kind: "local" },
  collections: {
    projects: collection({
      ...options,
      label: "Projects",
      path: "src/content/projects/*",
      schema: {
        ...common,
        status: text("Status", true),
        stack: list("Stack"),
        order: fields.number({
          label: "Order",
          validation: { isRequired: true },
        }),
        action: text("Action label", true),
        icon: text("Icon", true),
        thumbnail: text("Thumbnail path"),
        destination: text("Destination"),
      },
    }),
    wiki: collection({
      ...options,
      label: "Wiki",
      path: "src/content/wiki/**",
      schema: { ...common, ...note },
    }),
    log: collection({
      ...options,
      label: "Log",
      path: "src/content/log/*",
      schema: {
        ...common,
        ...note,
        category: choice("Category", categories),
        thumbnail: text("Thumbnail path"),
      },
    }),
    research: collection({
      ...options,
      label: "Research",
      path: "src/content/research/*",
      schema: {
        ...common,
        year: fields.integer({
          label: "Year",
          validation: { isRequired: true },
        }),
        authors: list("Authors"),
        status: text("Status", true),
        venue: text("Venue", true),
        type: choice("Type", researchTypes),
        pdf: text("PDF"),
        doi: text("DOI"),
        researchGate: text("ResearchGate URL"),
      },
    }),
  },
});
