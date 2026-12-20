/** Mirrors studio/schemaTypes/options.ts so labels read the same on the site as in the Studio. Safe for client components. */
export const TEAMS = [
  { title: "Sales and distribution", value: "sales" },
  { title: "Marketing and content", value: "marketing" },
  { title: "Operations", value: "operations" },
  { title: "Food and product", value: "food" },
  { title: "Design", value: "design" },
  { title: "Something else", value: "other" },
] as const;

const LABELS: Record<string, string> = {
  ...Object.fromEntries(TEAMS.map((t) => [t.value, t.title])),
  onsite: "On-site", hybrid: "Hybrid", remote: "Remote",
  "full-time": "Full-time", "part-time": "Part-time", freelance: "Freelance", contract: "Contract", internship: "Internship",
};

export const label = (value?: string) => (value ? LABELS[value] ?? value : "");
