import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";
import { mails } from "./email";
import { LANG_COOKIE, toLang } from "./i18n";
import { siteUrl, trustedOrigins } from "./site-url";

const isAdminEmail = (email: string) =>
  !!process.env.ADMIN_EMAIL && email.trim().toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase();

function langFromCookie(cookie: string | null | undefined) {
  const match = cookie?.match(new RegExp(`(?:^|;\\s*)${LANG_COOKIE}=([a-z]{2})`));
  return toLang(match?.[1]);
}

/** Tell Danick someone is waiting — only once their email is confirmed. */
async function notifyAdmin(user: { name: string; email: string }) {
  if (!isAdminEmail(user.email)) await mails.newRequest(`${user.name} (${user.email})`);
}

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, prompt: "select_account" as const } }
    : {};

/** Set to true once Google login works; until then the button shows "coming soon". */
const GOOGLE_LOGIN_OPEN = false;
export type GoogleMode = "open" | "soon" | "off";
export const googleMode: GoogleMode = !("google" in google) ? "off" : GOOGLE_LOGIN_OPEN ? "open" : "soon";

export const auth = betterAuth({
  baseURL: siteUrl(),
  trustedOrigins: trustedOrigins(),
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await mails.reset(user.email, (user as { lang?: string }).lang ?? "fr", url);
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await mails.verify(user.email, (user as { lang?: string }).lang ?? "fr", url);
    },
    afterEmailVerification: async (user) => {
      await notifyAdmin(user);
    },
  },
  socialProviders: google,
  user: {
    additionalFields: {
      status: { type: "string", defaultValue: "pending", input: false },
      role: { type: "string", defaultValue: "member", input: false },
      lang: { type: "string", defaultValue: "fr", input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          const lang = langFromCookie(ctx?.headers?.get("cookie") ?? ctx?.request?.headers.get("cookie"));
          const admin = isAdminEmail(user.email);
          return {
            data: { ...user, lang, status: admin ? "approved" : "pending", role: admin ? "admin" : "member" },
          };
        },
        after: async (user) => {
          // Google accounts are verified right away; email accounts after the link (see above).
          if (user.emailVerified) await notifyAdmin(user);
        },
      },
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 60, max: 3 },
    },
  },
  plugins: [nextCookies()],
});

export type AuthUser = typeof auth.$Infer.Session.user;
