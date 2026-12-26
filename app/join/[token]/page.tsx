import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { JoinButtons } from "@/components/join/JoinClient";
import { canJoinTree, canUseSite } from "@/lib/access";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { isTokenShape } from "@/lib/invites";
import { findLinkInvite } from "@/lib/members";
import { memberRole } from "@/lib/membership";
import { getUser } from "@/lib/session";

const primary = "flex w-full items-center justify-center rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-2";
const ghost = "flex w-full items-center justify-center rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-paper";

// The address holds a secret: keep it out of search engines and out of the Referer header.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

/** A one-time join link: whoever opens it, signs in and confirms becomes that person in the tree. */
export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  const lang = await getLang();
  const d = dictionaries[lang];
  const ui = d.ui;
  const shell = (children: ReactNode) => (
    <AuthShell d={d} lang={lang} title={ui.joinTitle}>
      {children}
    </AuthShell>
  );

  const invite = isTokenShape(token) ? await findLinkInvite(token) : null;
  if (!invite || invite.expired) {
    return shell(
      <>
        <p className="text-sm leading-relaxed">{ui.joinInvalid}</p>
        <Link href="/" className={`mt-5 ${ghost}`}>
          {ui.myTree}
        </Link>
      </>,
    );
  }

  // Only the token goes in addresses, never names.
  const here = `/join/${token}`;
  const intro = (
    <>
      <p className="mb-2 font-display text-lg leading-snug text-forest">{ui.joinIntro(invite.ownerName, invite.personName)}</p>
      <p className="mb-5 text-sm leading-relaxed text-muted">{ui.joinExplain}</p>
    </>
  );

  const user = await getUser();
  if (!user) {
    return shell(
      <>
        {intro}
        <p className="mb-3 text-sm">{ui.joinLoginFirst}</p>
        <div className="flex flex-col gap-2">
          <Link href={`/login?next=${encodeURIComponent(here)}`} className={primary}>
            {ui.login}
          </Link>
          <Link href={`/register?next=${encodeURIComponent(here)}`} className={ghost}>
            {ui.register}
          </Link>
        </div>
      </>,
    );
  }
  if (!canUseSite(user)) redirect("/pending");
  if (!user.username) {
    return shell(
      <>
        {intro}
        <Link href={`/profile?next=${encodeURIComponent(here)}`} className={primary}>
          {ui.profileChoose}
        </Link>
      </>,
    );
  }
  if (user.id === invite.ownerId) {
    return shell(
      <>
        {intro}
        <p className="mb-4 text-sm">{ui.joinOwnTree}</p>
        <Link href="/" className={primary}>
          {ui.myTree}
        </Link>
      </>,
    );
  }
  if (!canJoinTree(user)) {
    return shell(
      <>
        {intro}
        <p className="text-sm">{ui.inviteErrorAdmin}</p>
      </>,
    );
  }
  if (await memberRole(invite.treeId, user.id)) {
    return shell(
      <>
        {intro}
        <p className="mb-4 text-sm">{ui.joinAlreadyMember}</p>
        <Link href={`/tree/${invite.ownerId}`} className={primary}>
          {ui.viewTree}
        </Link>
      </>,
    );
  }
  return shell(
    <>
      {intro}
      <JoinButtons lang={lang} token={token} />
    </>,
  );
}
