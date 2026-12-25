import { and, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import Link from "next/link";
import { db, schema } from "@/db";
import { FriendSearch, RequestButtons } from "@/components/friends/FriendsClient";
import { LangSwitch } from "@/components/LangSwitch";
import { canOwnTree } from "@/lib/access";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";

export default async function FriendsPage() {
  const me = await requireUser();
  const lang = await getLang();
  const ui = dictionaries[lang].ui;
  const { friendship } = schema;
  const from = alias(schema.user, "from_user");
  const to = alias(schema.user, "to_user");
  const rows = await db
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
    .orderBy(friendship.createdAt);

  const incoming = rows.filter((r) => r.status === "pending" && r.toId === me.id);
  const outgoing = rows.filter((r) => r.status === "pending" && r.fromId === me.id);
  const friends = rows
    .filter((r) => r.status === "accepted")
    .map((r) => (r.fromId === me.id ? { id: r.id, userId: r.toId, name: r.toName, username: r.toUsername } : { id: r.id, userId: r.fromId, name: r.fromName, username: r.fromUsername }));

  const box = "divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card";
  const title = "mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted";

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl">{ui.friends}</h1>
        <div className="flex items-center gap-3">
          <LangSwitch lang={lang} label={ui.language} />
          <Link href={canOwnTree(me) ? "/" : "/admin"} className="text-sm text-muted underline-offset-2 hover:underline">
            ← {canOwnTree(me) ? ui.myTree : ui.admin}
          </Link>
        </div>
      </div>
      <p className="mb-6 text-sm text-muted">{ui.friendsIntro}</p>

      <FriendSearch lang={lang} />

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
  );
}
