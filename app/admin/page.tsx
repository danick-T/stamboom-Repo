import { desc } from "drizzle-orm";
import Link from "next/link";
import { LogoutButton } from "@/components/auth/forms";
import { LangSwitch } from "@/components/LangSwitch";
import { db, schema } from "@/db";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { requireAdmin } from "@/lib/session";
import { isBlocked } from "@/lib/access";
import { setBlocked } from "./actions";

export default async function AdminPage() {
  const admin = await requireAdmin();
  const lang = await getLang();
  const ui = dictionaries[lang].ui;
  const users = await db.select().from(schema.user).orderBy(desc(schema.user.createdAt));
  const others = users.filter((u) => u.id !== admin.id);
  const groups = [
    { title: ui.adminActive, blocked: false, action: { blocked: "true", label: ui.block } },
    { title: ui.adminBlocked, blocked: true, action: { blocked: "false", label: ui.unblock } },
  ];
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium" });

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl">{ui.adminTitle}</h1>
        <div className="flex items-center gap-3 text-sm text-muted">
          <LangSwitch lang={lang} label={ui.language} />
          <Link href="/friends" className="underline-offset-2 hover:underline">
            {ui.friends}
          </Link>
          <LogoutButton label={ui.logout} className="underline-offset-2 hover:underline" />
        </div>
      </div>
      {groups.map((g) => {
        const list = others.filter((u) => isBlocked(u) === g.blocked);
        return (
          <section key={g.title} className="mb-8">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
              {g.title}
              <span className="rounded-full bg-line/60 px-2 py-0.5 text-xs text-ink">{list.length}</span>
            </h2>
            {list.length === 0 ? (
              <p className="text-sm text-muted">{ui.nobody}</p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
                {list.map((u) => (
                  <li key={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{u.name}</p>
                      <p className="truncate text-sm text-muted">
                        {u.username ? `@${u.username} · ` : ""}{u.email} · {ui.signedUpOn} {date.format(u.createdAt)}
                      </p>
                    </div>
                    <form action={setBlocked}>
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="blocked" value={g.action.blocked} />
                      <button
                        className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                          g.blocked ? "bg-dad text-white hover:bg-dad/90" : "border border-line bg-white hover:bg-paper"
                        }`}
                      >
                        {g.action.label}
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </main>
  );
}
