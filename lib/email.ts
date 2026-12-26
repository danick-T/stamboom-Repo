import "server-only";
import { APP_NAME } from "./brand";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import { dictionaries, toLang } from "./i18n";
import { siteUrl } from "./site-url";

type Mail = { to: string; subject: string; text: string; button?: { label: string; url: string } };

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function html({ subject, text, button }: Mail) {
  return `<!doctype html><html><body style="margin:0;background:#f4f2e7;font-family:Georgia,serif;color:#16302a">
<div style="max-width:480px;margin:32px auto;border-radius:16px;overflow:hidden;border:1px solid #d3d9c2;background:#fffdf7">
<div style="background:#0f4537;padding:18px 32px;font-size:20px;color:#fbf8ef"><span style="color:#d9a066">&#9679;</span> ${APP_NAME}</div>
<div style="padding:28px 32px 32px">
<h1 style="font-size:22px;margin:0 0 16px">${escape(subject)}</h1>
<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;margin:0 0 24px">${escape(text)}</p>
${button ? `<a href="${escape(button.url)}" style="display:inline-block;background:#0f4537;color:#fbf8ef;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold;padding:12px 20px;border-radius:10px">${escape(button.label)}</a>` : ""}
</div></div></body></html>`;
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
        from: { name: APP_NAME, address: GMAIL_USER },
        to: mail.to,
        subject: mail.subject,
        text: plainText(mail),
        html: html(mail),
      });
      return;
    }
    if (RESEND_API_KEY) {
      const { error } = await new Resend(RESEND_API_KEY).emails.send({
        from: process.env.EMAIL_FROM || `${APP_NAME} <onboarding@resend.dev>`,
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

const site = siteUrl;

export const mails = {
  verify: (to: string, lang: string, url: string) => {
    const e = dictionaries[toLang(lang)].email;
    return sendMail({ to, subject: e.verifySubject, text: e.verifyBody, button: { label: e.verifyButton, url } });
  },
  reset: (to: string, lang: string, url: string) => {
    const e = dictionaries[toLang(lang)].email;
    return sendMail({ to, subject: e.resetSubject, text: e.resetBody, button: { label: e.resetButton, url } });
  },
  friendRequest: (to: string, lang: string, who: string) => {
    const e = dictionaries[toLang(lang)].email;
    return sendMail({ to, subject: e.friendSubject, text: e.friendBody(who), button: { label: e.friendButton, url: `${site()}/friends` } });
  },
  /** Someone invites this account to be `personName` in their tree; they accept on the Shared trees page. */
  treeInvite: (to: string, lang: string, who: string, personName: string) => {
    const e = dictionaries[toLang(lang)].email;
    return sendMail({
      to,
      subject: e.treeInviteSubject(who),
      text: e.treeInviteBody(who, personName),
      button: { label: e.treeInviteButton, url: `${site()}/shared` },
    });
  },
};
