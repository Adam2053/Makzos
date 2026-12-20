"use server";

import { after } from "next/server";
import { getOpenRoleById } from "@/sanity/careers";
import { writeClient } from "@/sanity/client";
import { sendApplicationEmail } from "./application-email";
import { MAX_CV_BYTES, MAX_CV_MB } from "./application-limits";

export type ApplyState = { status: "idle" } | { status: "error"; message: string } | { status: "sent"; firstName: string };

const field = (data: FormData, key: string, max: number) => String(data.get(key) ?? "").trim().slice(0, max);
const fail = (message: string): ApplyState => ({ status: "error", message });

export async function submitApplication(_previous: ApplyState, data: FormData): Promise<ApplyState> {
  if (field(data, "company_website", 200)) return { status: "sent", firstName: "there" };

  const name = field(data, "name", 100);
  const email = field(data, "email", 200);
  const phone = field(data, "phone", 30);
  const roleId = field(data, "roleId", 100);
  const cv = data.get("cv");

  if (name.length < 2) return fail("Add your full name.");
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return fail("Add a valid email address.");
  if (!/^[+\d][\d\s()+-]{6,29}$/.test(phone)) return fail("Add a valid phone number.");
  if (data.get("consent") !== "yes") return fail("Please agree to the application data being stored.");
  if (!(cv instanceof File) || cv.size === 0 || cv.size > MAX_CV_BYTES) return fail(`Attach your CV as a PDF up to ${MAX_CV_MB} MB.`);

  let role;
  try { role = await getOpenRoleById(roleId); }
  catch { return fail("We couldn’t check this role. Please try again."); }
  if (!role) return fail("This role is no longer open. Please return to the careers page.");

  const answers: { _type: "applicationAnswer"; _key: string; question: string; answer: string }[] = [];
  for (const question of role.applicationQuestions) {
    const values = data.getAll(`q:${question.key}`).filter((value): value is string => typeof value === "string").map((value) => value.trim()).filter(Boolean);
    if (question.required && values.length === 0) return fail(`Answer “${question.label}” before sending.`);
    if (values.some((value) => value.length > (question.type === "long" ? 3000 : 500))) return fail(`Shorten your answer to “${question.label}”.`);
    if (question.type === "single" && values.length > 1) return fail(`Choose one answer for “${question.label}”.`);
    if ((question.type === "single" || question.type === "multi") && values.some((value) => !question.options?.includes(value))) return fail(`Choose a listed answer for “${question.label}”.`);
    if (question.maxWords && values.join(" ").split(/\s+/).filter(Boolean).length > question.maxWords) return fail(`Keep “${question.label}” within ${question.maxWords} words.`);
    answers.push({ _type: "applicationAnswer", _key: question.key, question: question.label, answer: values.join(", ") });
  }

  const buffer = Buffer.from(await cv.arrayBuffer());
  if (buffer.subarray(0, 5).toString() !== "%PDF-") return fail("Attach a valid PDF for your CV.");

  let applicationId: string;
  try {
    const asset = await writeClient.assets.upload("file", buffer, { filename: cv.name.slice(0, 120), contentType: "application/pdf" });
    const application = await writeClient.create({
      _type: "application", status: "new",
      role: { _type: "reference", _ref: role._id }, team: role.team,
      name, email, phone,
      cv: { _type: "file", asset: { _type: "reference", _ref: asset._id } },
      answers, submittedAt: new Date().toISOString(), notificationStatus: "pending",
    });
    applicationId = application._id;
  } catch (error) {
    console.error("Could not save careers application", error);
    return fail("We couldn’t send your application. Please try again or use the email option below.");
  }

  const { title: roleTitle } = role;
  after(async () => {
    let messageId: string | null = null;
    let notificationStatus = "failed";
    try {
      messageId = await sendApplicationEmail({ id: applicationId, roleTitle, name, email, phone, answers, cv: buffer });
      notificationStatus = messageId ? "sent" : "not-configured";
    } catch (error) {
      console.error("Could not email careers application", applicationId, error);
    }

    try {
      await writeClient.patch(applicationId).set({
        notificationStatus,
        ...(messageId && { notificationEmailId: messageId }),
      }).commit();
    } catch (error) {
      console.error("Could not record careers notification status", applicationId, error);
    }
  });

  return { status: "sent", firstName: name.split(/\s+/)[0] };
}
