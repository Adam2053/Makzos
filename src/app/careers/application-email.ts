import "server-only";

import { setTimeout as delay } from "node:timers/promises";

type ApplicationEmail = {
  id: string;
  roleTitle: string;
  name: string;
  email: string;
  phone: string;
  answers: readonly { question: string; answer: string }[];
  cv: Buffer;
};

const category = "job-application";
const hiringInbox = "solivrainnovationspvtltd@gmail.com";
const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => entities[character]);

function renderApplicationEmail(application: ApplicationEmail) {
  const { roleTitle, name, email, phone } = application;
  const answers = application.answers.filter(({ answer }) => answer);
  const fields = [["Candidate", name], ["Email", email], ["Phone", phone]];
  const rows = fields.map(([label, value]) => `
    <tr>
      <th scope="row" align="left" valign="top" style="padding:8px 16px 8px 0;font-size:14px;">${label}</th>
      <td style="padding:8px 0;font-size:15px;overflow-wrap:anywhere;">${escapeHtml(value)}</td>
    </tr>`).join("");
  const questionnaire = answers.map(({ question, answer }) => `
    <p style="margin:0 0 6px;font-size:15px;font-weight:700;">${escapeHtml(question)}</p>
    <p style="margin:0 0 20px;font-size:15px;overflow-wrap:anywhere;">${escapeHtml(answer).replace(/\r?\n/g, "<br>")}</p>`).join("");

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Makzo’s job application</title></head>
<body style="margin:0;background:#f1f1f1;color:#000;font-family:Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f1f1;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;">
        <tr><td style="background:#ea4b2b;padding:24px;color:#000;">
          <p style="margin:0 0 12px;font-size:30px;font-weight:900;letter-spacing:-1px;">MAKZO’S</p>
          <h1 style="margin:0;font-size:24px;line-height:1.2;">New job application</h1>
        </td></tr>
        <tr><td style="padding:24px;line-height:1.5;">
          <h2 style="margin:0 0 12px;font-size:20px;">${escapeHtml(roleTitle)}</h2>
          <table cellspacing="0" cellpadding="0" style="width:100%;">${rows}</table>
          <p style="margin:16px 0;padding:12px 16px;background:#f1f1f1;font-size:14px;"><strong>Attachment</strong> CV.pdf</p>
          ${questionnaire ? `<h2 style="margin:24px 0 12px;font-size:18px;">Questionnaire</h2>${questionnaire}` : ""}
          <p style="margin:24px 0 0;color:#454545;font-size:12px;overflow-wrap:anywhere;">Application ID ${escapeHtml(application.id)}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    "Makzo’s — New job application",
    roleTitle,
    fields.map(([label, value]) => `${label}: ${value}`).join("\n"),
    "Attachment: CV.pdf",
    ...answers.map(({ question, answer }) => `${question}\n${answer}`),
    `Application ID: ${application.id}`,
  ].join("\n\n");

  return { html, text };
}

export async function sendApplicationEmail(application: ApplicationEmail): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CAREERS_FROM_EMAIL?.trim();
  if (!apiKey || !from) return null;

  const { roleTitle, name, email } = application;
  const subject = `[${category}] ${roleTitle} — ${name}`.replace(/\s+/g, " ").trim();
  const body = JSON.stringify({
    from,
    to: [hiringInbox],
    reply_to: email,
    subject,
    ...renderApplicationEmail(application),
    attachments: [{ filename: "CV.pdf", content: application.cv.toString("base64"), content_type: "application/pdf" }],
    tags: [{ name: "category", value: category }],
    headers: { "X-Makzos-Category": category },
  });
  const send = () => fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `${category}/${application.id}`,
    },
    body,
    signal: AbortSignal.timeout(5_000),
  });

  let response = await send().catch(() => null);
  if (!response || response.status === 408 || response.status === 429 || response.status >= 500) {
    await delay(1_000);
    response = await send();
  }
  if (!response.ok) throw new Error(`Resend returned HTTP ${response.status}`);

  const { id } = await response.json();
  if (typeof id !== "string" || !id) throw new Error("Resend did not return an email ID");
  return id;
}
