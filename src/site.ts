const root = import.meta.env.BASE_URL.replace(/\/$/, "");
export const path = (route: string) => root + "/" + route.replace(/^\//, "");
export const products = [
  { id: "genie-3d", name: "Genie3D", href: "https://genie3d.grumpypug.dev/" },
  { id: "pinpoint", name: "Pinpoint", href: "https://pinpoint.grumpypug.dev/" },
];
export const projectHref = (id: string, destination?: string) =>
  destination?.startsWith("https://") ? destination : path(destination || "/projects/" + id + "/");
export const remarkEnabled = import.meta.env.PUBLIC_REMARK_ENABLED === "true";
export const email = (import.meta.env.PUBLIC_CONTACT_EMAIL || "").trim();
export const contact = email ? "mailto:" + email : path("/about/#contact");
export const supportPlatforms = [
  {brand: "buymeacoffee", label: "Buy Me a Coffee", action: "Buy me a coffee", url: import.meta.env.PUBLIC_BUYMEACOFFEE_URL || ""},
  {brand: "kofi", label: "Ko-fi", action: "Support on Ko-fi", url: import.meta.env.PUBLIC_KOFI_URL || ""},
  {brand: "github", label: "GitHub Sponsors", action: "Sponsor on GitHub", url: import.meta.env.PUBLIC_GITHUB_SPONSORS_URL || ""},
  {brand: "patreon", label: "Patreon", action: "Join on Patreon", url: import.meta.env.PUBLIC_PATREON_URL || ""},
];
export const accounts = [
  {brand: "github", label: "GitHub", url: import.meta.env.PUBLIC_GITHUB_URL || ""},
  ...supportPlatforms,
];
export const dateLabel = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);

export const readMinutes = (body = "") => Math.max(1, Math.ceil(body.trim().split(/\s+/).length / 210));
export const profiles = [
  { label: "ResearchGate", url: import.meta.env.PUBLIC_RESEARCHGATE_URL },
  { label: "GitHub", url: import.meta.env.PUBLIC_GITHUB_URL },
  { label: "ORCID", url: import.meta.env.PUBLIC_ORCID_URL },
  { label: "Google Scholar", url: import.meta.env.PUBLIC_SCHOLAR_URL },
  { label: "Hugging Face", url: import.meta.env.PUBLIC_HUGGINGFACE_URL },
];
