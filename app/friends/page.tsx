import { barLink, TopBar } from "@/components/brand/TopBar";
import { and, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import Link from "next/link";
import { db, schema } from "@/db";
import { FriendSearch, RequestButtons } from "@/components/friends/FriendsClient";
import { LeaveTreeButton, TreeInviteButtons } from "@/components/friends/TreeMembership";
import { LangSwitch } from "@/components/LangSwitch";
import { canOwnTree } from "@/lib/access";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { invitesFor } from "@/lib/members";
import { membershipsOf } from "@/lib/membership";
import { requireUser } from "@/lib/session";

export default async function FriendsPage() {
  const me = await requireUser();
  const lang = await getLang();
  const ui = dictionaries[lang].ui;
  const { friendship } = schema;
  const from = alias(schema.user, "from_user");
  const to = alias(schema.user, "to_user");
  const [rows, treeInvites, memberships] = await Promise.all([
    db
      .select({
        id: friendship.id,
        status: friendship.status,
        fromId: from.id,
        fromName: from.name,
        fromUsername: from.username,
        toId: to.id,
        toName: to.name,
        toUsername: to.username,
      })
      .from(friendship)
      .innerJoin(from, eq(friendship.requesterId, from.id))
      .innerJoin(to, eq(friendship.addresseeId, to.id))
      .where(or(eq(friendship.requesterId, me.id), and(eq(friendship.addresseeId, me.id))))
      .orderBy(friendship.createdAt),
    invitesFor(me.id),
    membershipsOf(me.id),
  ]);

  const incoming = rows.filter((r) => r.status === "pending" && r.toId === me.id);
  const outgoing = rows.filter((r) => r.status === "pending" && r.fromId === me.id);
  const friends = rows
    .filter((r) => r.status === "accepted")
    .map((r) => (r.fromId === me.id ? { id: r.id, userId: r.toId, name: r.toName, username: r.toUsername } : { id: r.id, userId: r.fromId, name: r.fromName, username: r.fromUsername }));

  const box = "divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card";
  const title = "mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted";

  return (
    <>
    <TopBar>
      <LangSwitch lang={lang} label={ui.language} tone="dark" />
      <Link href={canOwnTree(me) ? "/" : "/admin"} className={barLink}>
        ← {canOwnTree(me) ? ui.myTree : ui.admin}
      </Link>
    </TopBar>
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="mb-2 font-display text-3xl text-forest">{ui.friends}</h1>
      <p className="mb-6 text-sm text-muted">{ui.friendsIntro}</p>

      <FriendSearch lang={lang} />

      {treeInvites.length > 0 && (
        <section className="mb-8">
          <h2 className={title}>{ui.treeInvitesTitle}</h2>
          <ul className={box}>
            {treeInvites.map((i) => (
              <li key={i.inviteId} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <p className="min-w-0 flex-1 font-medium">{ui.treeInviteLine(i.ownerName, i.personName)}</p>
                <TreeInviteButtons lang={lang} inviteId={i.inviteId} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {incoming.length > 0 && (
        <section className="mb-8">
          <h2 className={title}>{ui.incoming}</h2>
          <ul className={box}>
            {incoming.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {r.fromName} <span className="font-normal text-muted">{ui.wantsToBeFriend}</span>
                  </p>
                  {r.fromUsername && <p className="truncate text-sm text-muted">@{r.fromUsername}</p>}
                </div>
                <RequestButtons lang={lang} requestId={r.id} kind="incoming" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-8">
        <h2 className={title}>{ui.friendsList}</h2>
        {friends.length === 0 ? (
          <p className="text-sm text-muted">{ui.nobody}</p>
        ) : (
          <ul className={box}>
            {friends.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{f.name}</p>
                  {f.username && <p className="truncate text-sm text-muted">@{f.username}</p>}
                </div>
                <Link href={`/tree/${f.userId}`} className="rounded-lg bg-dad px-3 py-1.5 text-sm font-semibold text-white hover:bg-dad/90">
                  {ui.viewTree}
                </Link>
                <RequestButtons lang={lang} requestId={f.id} kind="friend" />
              </li>
            ))}
          </ul>
        )}
      </section>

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

      {outgoing.length > 0 && (
        <section className="mb-8">
          <h2 className={title}>{ui.outgoing}</h2>
          <ul className={box}>
            {outgoing.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.toName}</p>
                  {r.toUsername && <p className="truncate text-sm text-muted">@{r.toUsername}</p>}
                </div>
                <RequestButtons lang={lang} requestId={r.id} kind="outgoing" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
    </>
  );
}
