import "server-only";
import type { PortableTextBlock } from "@portabletext/react";
import { readClient } from "./client";

export { label } from "./options";

export type ApplicationQuestion = {
  _key: string;
  key: string;
  label: string;
  type: "short" | "long" | "single" | "multi";
  options?: string[];
  required?: boolean;
  maxWords?: number;
  help?: string;
};

export type CareersPage = {
  heading: string;
  intro: string;
  noOpenRolesMessage: string;
  seoTitle?: string;
  seoDescription?: string;
};

export type RoleSummary = {
  _id: string;
  title: string;
  slug: string;
  team: string;
  location: string;
  workplace: string;
  employmentType: string;
  experience?: string;
  summary: string;
};

export type Role = RoleSummary & {
  description: PortableTextBlock[];
  reportsTo?: string;
  workingDays?: string;
  startDate?: string;
  compensation?: string;
  jobDescriptionPdf?: string;
  questionnairePdf?: string;
  applicationEmail: string;
  applicationSubject: string;
  applicationQuestions: ApplicationQuestion[];
};

const ROLE_FIELDS = `_id, title, "slug": slug.current, team, location, workplace, employmentType, experience, summary`;
const OPEN = `_type == "jobPosting" && status == "open" && defined(slug.current)`;
const CAREERS_QUERY = `{
  "page": *[_id == "careersPage"][0]{
    heading, intro, seoTitle, seoDescription,
    "noOpenRolesMessage": select(
      noOpenRolesMessage == "Nothing open today. Send a note and we’ll write when something fits." => "There are no open roles right now. Check back soon.",
      noOpenRolesMessage
    )
  },
  "roles": *[${OPEN}] | order(publishedAt desc){${ROLE_FIELDS}}
}`;
const ROLE_QUERY = `*[${OPEN} && slug.current == $slug][0]{${ROLE_FIELDS}, description, reportsTo, workingDays, startDate, compensation, jobDescriptionPdf, questionnairePdf, applicationEmail, applicationSubject, "applicationQuestions": coalesce(applicationQuestions[]{_key, key, label, type, options, required, maxWords, help}, [])}`;
const ROLE_BY_ID = `*[${OPEN} && _id == $id][0]{_id, team, title, "applicationQuestions": coalesce(applicationQuestions[]{key, label, type, options, required, maxWords}, [])}`;

export async function getCareers(): Promise<{ page: CareersPage; roles: RoleSummary[] }> {
  const data = await readClient.fetch<{page: CareersPage | null; roles: RoleSummary[]}>(CAREERS_QUERY);
  return {
    page: data.page ?? {
      heading: "Work with us.",
      intro: "Explore the roles open at Makzo’s.",
      noOpenRolesMessage: "There are no open roles right now. Check back soon.",
    },
    roles: data.roles ?? [],
  };
}

export const getRole = (slug: string) => readClient.fetch<Role | null>(ROLE_QUERY, { slug });

export const getOpenRoleById = (id: string) => readClient.withConfig({ useCdn: false }).fetch<
  Pick<Role, "_id" | "team" | "title" | "applicationQuestions"> | null
>(ROLE_BY_ID, { id });
