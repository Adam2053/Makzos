"use client";

import { useActionState, useState } from "react";
import { Makhana } from "./Makhana";
import type { Role } from "@/sanity/careers";
import { submitApplication, type ApplyState } from "./actions";
import { MAX_CV_BYTES, MAX_CV_MB } from "./application-limits";
import styles from "./careers.module.css";

const INITIAL: ApplyState = { status: "idle" };

export function ApplicationForm({ role }: { role: Role }) {
  const [state, action, pending] = useActionState(submitApplication, INITIAL);
  const [clientError, setClientError] = useState<string | null>(null);
  const emailSubject = role.slug === "graphic-designer-social-media-content"
    ? `${role.applicationSubject} - Your Name`
    : role.applicationSubject;

  return (
    <div className={styles.applyPanel}>
      <div className={styles.applyIntro}>
        <h2>Apply for this role.</h2>
        <p>Complete the questions below and attach your CV as a PDF. We review every application and contact shortlisted candidates.</p>
      </div>
      {state.status === "sent" ? (
        <div className={styles.sent} role="status">
          <Makhana variant="fill" className={styles.seed} />
          <h3>Application received.</h3>
          <p>Thanks, {state.firstName}. Your application is with the Makzo&rsquo;s team.</p>
        </div>
      ) : (
        <form action={action} className={styles.form} onSubmit={(event) => {
          const data = new FormData(event.currentTarget);
          for (const q of role.applicationQuestions) {
            const answers = data.getAll(`q:${q.key}`).filter((value) => typeof value === "string" && value.trim());
            if (q.required && answers.length === 0) {
              event.preventDefault();
              setClientError(`Answer “${q.label}” before sending.`);
              return;
            }
            if (q.maxWords && answers.join(" ").split(/\s+/).filter(Boolean).length > q.maxWords) {
              event.preventDefault();
              setClientError(`Keep “${q.label}” within ${q.maxWords} words.`);
              return;
            }
          }
          const cv = data.get("cv");
          if (cv instanceof File && cv.size > MAX_CV_BYTES) {
            event.preventDefault();
            setClientError(`Attach a PDF up to ${MAX_CV_MB} MB.`);
            return;
          }
          setClientError(null);
        }}>
          <input type="hidden" name="roleId" value={role._id} />
          <div className={styles.trap} aria-hidden="true"><label>Company website<input name="company_website" tabIndex={-1} autoComplete="off" /></label></div>
          <label className={styles.field}><span>Full name <em>*</em></span><input name="name" autoComplete="name" required maxLength={100} /></label>
          <label className={styles.field}><span>Email address <em>*</em></span><input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
          <label className={styles.field}><span>Phone number (WhatsApp) <em>*</em></span><input name="phone" type="tel" autoComplete="tel" required maxLength={30} /></label>
          <label className={styles.field}><span>CV (PDF, up to {MAX_CV_MB} MB) <em>*</em></span><input name="cv" type="file" accept=".pdf,application/pdf" required /></label>
          {role.applicationQuestions.map((q) => (
            <div className={styles.field} key={q._key}>
              {q.type === "multi"
                ? <span id={`q-label-${q.key}`}>{q.label} {q.required && <em>*</em>}</span>
                : <label htmlFor={`q-${q.key}`}>{q.label} {q.required && <em>*</em>}</label>}
              {q.help && <small>{q.help}</small>}
              {q.maxWords && <small>Up to {q.maxWords} words</small>}
              {q.type === "long" ? (
                <textarea id={`q-${q.key}`} name={`q:${q.key}`} rows={5} required={q.required} maxLength={3000} />
              ) : q.type === "single" ? (
                <select id={`q-${q.key}`} name={`q:${q.key}`} required={q.required} defaultValue="">
                  <option value="" disabled>Select an answer</option>
                  {q.options?.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : q.type === "multi" ? (
                <div className={styles.choices} role="group" aria-labelledby={`q-label-${q.key}`}>
                  {q.options?.map((option) => <label key={option} className={styles.choice}><input type="checkbox" name={`q:${q.key}`} value={option} />{option}</label>)}
                </div>
              ) : (
                <input id={`q-${q.key}`} name={`q:${q.key}`} required={q.required} maxLength={500} />
              )}
            </div>
          ))}
          <label className={styles.consent}><input type="checkbox" name="consent" value="yes" required />I agree to Makzo&rsquo;s storing my application to review it for this role.</label>
          {(clientError || state.status === "error") && <p className={styles.error} role="alert">{clientError || (state.status === "error" ? state.message : "")}</p>}
          <button className={styles.submit} type="submit" disabled={pending}>{pending ? "Sending…" : "Send application"}</button>
        </form>
      )}
      {role.questionnairePdf && (
        <div className={styles.emailOption}>
          <h3>Prefer email?</h3>
          <p>Download the questionnaire, fill it in, and email it with your CV (PDF) to <a href={`mailto:${role.applicationEmail}?subject=${encodeURIComponent(emailSubject)}`}>{role.applicationEmail}</a>. Use the subject “{emailSubject}”.</p>
          <a className={styles.textLink} href={role.questionnairePdf} download>Download questionnaire (PDF)</a>
        </div>
      )}
    </div>
  );
}
