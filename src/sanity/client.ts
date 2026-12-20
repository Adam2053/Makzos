import { createClient } from "@sanity/client";

/**
 * Server-only. The dataset is private (applications hold personal details), so every
 * read carries a token. Only import this from Server Components and Server Actions.
 */
const config = {
  projectId: "9qu37lwy",
  dataset: "production",
  apiVersion: "2026-12-01",
  perspective: "published",
} as const;

/** Reads published content only, so drafts and unpublished roles never reach the site. */
export const readClient = createClient({ ...config, useCdn: true, token: process.env.SANITY_API_READ_TOKEN });

/** Used by the careers form alone, to create application documents. */
export const writeClient = createClient({ ...config, useCdn: false, token: process.env.SANITY_API_WRITE_TOKEN });
