import Link from "next/link";
import { redirect } from "next/navigation";
import { LeaveTreeButton, TreeInviteButtons } from "@/components/friends/TreeMembership";
import { AppHeader } from "@/components/nav/AppHeader";
import { isAdmin } from "@/lib/access";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { invitesFor } from "@/lib/members";
import { membershipsOf } from "@/lib/membership";
import { navCounts } from "@/lib/nav";
import { requireUser } from "@/lib/session";

/** "Shared trees": other people's trees I am in, and invitations to join one. */
export default async function SharedPage() {
  const me = await requireUser();
  if (isAdmin(me)) redirect("/admin");
  const lang = await getLang();
  const ui = dictionaries[lang].ui;
  const [invites, memberships, counts] = await Promise.all([invitesFor(me.id), membershipsOf(me.id), navCounts(me.id)]);

  const box = "divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card";
  const title = "mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted";

  return (
    <>
      <AppHeader lang={lang} active="shared" counts={counts} admin={false} viewerName={me.name} />
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        <h1 className="mb-2 font-display text-3xl text-forest">{ui.sharedTitle}</h1>
        <p className="mb-6 text-sm text-muted">{ui.sharedIntro}</p>

        {invites.length > 0 && (
          <section className="mb-8">
            <h2 className={title}>
              {ui.treeInvitesTitle}
              <span className="rounded-full bg-peach px-2 py-0.5 text-xs font-semibold normal-case text-forest">{invites.length}</span>
            </h2>
            <ul className={box}>
              {invites.map((i) => (
                <li key={i.inviteId} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <p className="min-w-0 flex-1 font-medium">{ui.treeInviteLine(i.ownerName, i.personName)}</p>
                  <TreeInviteButtons lang={lang} inviteId={i.inviteId} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {memberships.length > 0 && (
          <section className="mb-8">
            <h2 className={title}>{ui.myTreesTitle}</h2>
            <ul className={box}>
              {memberships.map((m) => (
                <li key={m.treeId} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <p className="min-w-0 flex-1 truncate font-medium">{ui.treeOfAs(m.ownerName, m.personName ?? "?")}</p>
                  <Link href={`/tree/${m.ownerId}`} className="rounded-lg bg-dad px-3 py-1.5 text-sm font-semibold text-white hover:bg-dad/90">
                    {ui.viewTree}
                  </Link>
                  <LeaveTreeButton lang={lang} treeId={m.treeId} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {invites.length === 0 && memberships.length === 0 && (
          <p className="rounded-2xl border border-line bg-card px-4 py-6 text-center text-sm text-muted">{ui.sharedEmpty}</p>
        )}
      </main>
    </>
  );
}
