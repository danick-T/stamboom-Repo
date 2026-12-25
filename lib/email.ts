import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import { dictionaries, toLang } from "./i18n";

type Mail = { to: string; subject: string; text: string; button?: { label: string; url: string } };

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function html({ subject, text, button }: Mail) {
  return `<!doctype html><html><body style="margin:0;background:#f6f1ea;font-family:Georgia,serif;color:#2b2118">
<div style="max-width:480px;margin:32px auto;background:#fffdf9;border-radius:16px;padding:32px;border:1px solid #eadfce">
<h1 style="font-size:22px;margin:0 0 16px">${escape(subject)}</h1>
<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;margin:0 0 24px">${escape(text)}</p>
${button ? `<a href="${escape(button.url)}" style="display:inline-block;background:#8a4b2a;color:#fff;text-decoration:none;font-family:Arial,sans-serif;padding:12px 20px;border-radius:10px">${escape(button.label)}</a>` : ""}
</div></body></html>`;
}

const plainText = (mail: Mail) => (mail.button ? `${mail.text}\n\n${mail.button.url}` : mail.text);

let gmail: Transporter | undefined;

/**
 * Sends one mail. In this order:
 * 1. Gmail (GMAIL_USER + GMAIL_APP_PASSWORD): works for everyone, no own domain needed.
 * 2. Resend (RESEND_API_KEY): without an own domain, only to your own Resend address.
 * 3. Nothing set up (on your PC): the mail is printed in the terminal.
 */
export async function sendMail(mail: Mail) {
  const { GMAIL_USER, GMAIL_APP_PASSWORD, RESEND_API_KEY } = process.env;
  try {
    if (GMAIL_USER && GMAIL_APP_PASSWORD) {
      gmail ??= nodemailer.createTransport({
        service: "gmail",
        auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD.replace(/\s+/g, "") },
      });
      await gmail.sendMail({
        from: { name: "Notre famille", address: GMAIL_USER },
        to: mail.to,
        subject: mail.subject,
        text: plainText(mail),
        html: html(mail),
      });
      return;
    }
    if (RESEND_API_KEY) {
      const { error } = await new Resend(RESEND_API_KEY).emails.send({
        from: process.env.EMAIL_FROM || "Notre famille <onboarding@resend.dev>",
        to: mail.to,
        subject: mail.subject,
        text: plainText(mail),
        html: html(mail),
      });
      if (error) console.error("Mail not sent:", error);
      return;
    }
  } catch (error) {
    console.error("Mail not sent:", error);
    return;
  }
  console.log(`\n✉️  [mail to ${mail.to}] ${mail.subject}\n   ${mail.text}${mail.button ? `\n   ${mail.button.label}: ${mail.button.url}` : ""}\n`);
}

const site = () => process.env.BETTER_AUTH_URL || "http://localhost:3000";

export const mails = {
  verify: (to: string, lang: string, url: string) => {
    const e = dictionaries[toLang(lang)].email;
    return sendMail({ to, subject: e.verifySubject, text: e.verifyBody, button: { label: e.verifyButton, url } });
  },
  reset: (to: string, lang: string, url: string) => {
    const e = dictionaries[toLang(lang)].email;
    return sendMail({ to, subject: e.resetSubject, text: e.resetBody, button: { label: e.resetButton, url } });
  },
  approved: (to: string, lang: string) => {
    const e = dictionaries[toLang(lang)].email;
    return sendMail({ to, subject: e.approvedSubject, text: e.approvedBody, button: { label: e.approvedButton, url: site() } });
  },
  newRequest: (who: string) => {
    const admin = process.env.ADMIN_EMAIL;
    if (!admin) return;
    const e = dictionaries.fr.email;
    return sendMail({ to: admin, subject: e.newRequestSubject, text: e.newRequestBody(who), button: { label: e.newRequestButton, url: `${site()}/admin` } });
  },
};
