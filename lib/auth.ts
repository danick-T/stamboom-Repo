import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { db, schema } from "@/db";
import { mails } from "./email";
import { LANG_COOKIE, toLang } from "./i18n";
import { cleanPersonName, cleanUsername, fullName, USERNAME_MAX, USERNAME_MIN } from "./profile";
import { siteUrl, trustedOrigins } from "./site-url";

const isAdminEmail = (email: string) =>
  !!process.env.ADMIN_EMAIL && email.trim().toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase();

function langFromCookie(cookie: string | null | undefined) {
  const match = cookie?.match(new RegExp(`(?:^|;\\s*)${LANG_COOKIE}=([a-z]{2})`));
  return toLang(match?.[1]);
}

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, prompt: "select_account" as const } }
    : {};

/** Set to true once Google login works; until then the button shows "coming soon". */
const GOOGLE_LOGIN_OPEN = false;
export type GoogleMode = "open" | "soon" | "off";
export const googleMode: GoogleMode = !("google" in google) ? "off" : GOOGLE_LOGIN_OPEN ? "open" : "soon";

const createAuth = () =>
  betterAuth({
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
  },
  socialProviders: google,
  user: {
    additionalFields: {
      status: { type: "string", defaultValue: "active", input: false },
      role: { type: "string", defaultValue: "member", input: false },
      lang: { type: "string", defaultValue: "fr", input: false },
      firstName: { type: "string", required: false, input: true },
      lastName: { type: "string", required: false, input: true },
    },
  },
  hooks: {
    // Signing up with email: first name, last name and username are required,
    // and the full name is made from the two parts.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      const body = (ctx.body ?? {}) as Record<string, unknown>;
      const firstName = cleanPersonName(body.firstName);
      const lastName = cleanPersonName(body.lastName);
      const handle = cleanUsername(body.username);
      if (!firstName || !lastName || !handle) {
        throw new APIError("BAD_REQUEST", { code: "PROFILE_REQUIRED", message: "First name, last name and a valid username are required" });
      }
      return { context: { body: { ...body, firstName, lastName, username: handle, name: fullName(firstName, lastName) } } };
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          const lang = langFromCookie(ctx?.headers?.get("cookie") ?? ctx?.request?.headers.get("cookie"));
          const admin = isAdminEmail(user.email);
          return {
            data: { ...user, lang, status: "active", role: admin ? "admin" : "member" },
          };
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
      "/sign-in/username": { window: 60, max: 5 },
      "/is-username-available": { window: 60, max: 30 },
      "/request-password-reset": { window: 60, max: 3 },
    },
  },
  plugins: [
    username({
      minUsernameLength: USERNAME_MIN,
      maxUsernameLength: USERNAME_MAX,
      usernameValidator: (value) => /^[a-zA-Z0-9_.]+$/.test(value),
      displayUsername: false,
    }),
    nextCookies(),
  ],
  });

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;
const real = () => (instance ??= createAuth());

/**
 * Better Auth starts on first use, not when this file is imported. The build
 * ("Collecting page data") imports it too, and without BETTER_AUTH_SECRET in the
 * build environment that logged "You are using the default secret" for nothing.
 * At runtime a missing secret still stops sign-in with that same clear error.
 */
export const auth: Auth = new Proxy({} as Auth, {
  get: (_target, prop) => Reflect.get(real(), prop),
  has: (_target, prop) => prop in real(),
});

export type AuthUser = typeof auth.$Infer.Session.user;
