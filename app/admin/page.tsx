import { desc } from "drizzle-orm";
import Link from "next/link";
import { db, schema } from "@/db";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { requireAdmin } from "@/lib/session";
import { setStatus } from "./actions";

export default async function AdminPage() {
  const admin = await requireAdmin();
  const lang = await getLang();
  const ui = dictionaries[lang].ui;
  const users = await db.select().from(schema.user).orderBy(desc(schema.user.createdAt));
  const others = users.filter((u) => u.id !== admin.id);
  const groups = [
    { title: ui.adminPending, status: "pending", actions: [["approved", ui.approve], ["rejected", ui.reject]] },
    { title: ui.adminApproved, status: "approved", actions: [["rejected", ui.revoke]] },
    { title: ui.adminRejected, status: "rejected", actions: [["approved", ui.approve]] },
  ] as const;
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium" });

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl">{ui.adminTitle}</h1>
        <Link href="/" className="text-sm text-muted underline-offset-2 hover:underline">
          ← {ui.backToTree}
        </Link>
      </div>
      {groups.map((g) => {
        const list = others.filter((u) => u.status === g.status);
        return (
          <section key={g.status} className="mb-8">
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
                        {u.email} · {ui.signedUpOn} {date.format(u.createdAt)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {g.actions.map(([status, label]) => (
                        <form key={status} action={setStatus}>
                          <input type="hidden" name="userId" value={u.id} />
                          <input type="hidden" name="status" value={status} />
                          <button
                            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                              status === "approved" ? "bg-dad text-white hover:bg-dad/90" : "border border-line bg-white hover:bg-paper"
                            }`}
                          >
                            {label}
                          </button>
                        </form>
                      ))}
                    </div>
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
