/**
 * The site's address, used for links in emails and for Google login.
 * BETTER_AUTH_URL wins; on Vercel the project's own address is used when it is empty.
 */
export function siteUrl(): string {
  const explicit = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/** Addresses allowed to send sign-in requests (production, this deployment, this branch). */
export function trustedOrigins(): string[] {
  const hosts = [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .filter(Boolean)
    .map((h) => `https://${h}`);
  return [...new Set([siteUrl(), ...hosts])];
}
