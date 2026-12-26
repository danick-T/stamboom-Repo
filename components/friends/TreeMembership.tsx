"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { acceptInvite, declineInvite, leaveTree, type AcceptResult } from "@/app/actions/members";
import { dictionaries } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

const primary = "rounded-lg bg-dad px-3 py-1.5 text-sm font-semibold text-white hover:bg-dad/90 disabled:opacity-50";
const ghost = "rounded-lg border border-line bg-white px-3 py-1.5 text-sm hover:bg-paper disabled:opacity-50";

type Failed = Extract<AcceptResult, { ok: false }>["error"];

/** Accept or decline an invite to be someone in another person's tree. */
export function TreeInviteButtons({ lang, inviteId }: { lang: Lang; inviteId: string }) {
  const ui = dictionaries[lang].ui;
  const router = useRouter();
  const [busy, start] = useTransition();
  const [error, setError] = useState<Failed | null>(null);
  const message: Record<Failed, string> = {
    invalid: ui.joinInvalid,
    member: ui.joinAlreadyMember,
    own: ui.joinOwnTree,
    admin: ui.inviteErrorAdmin,
    linked: ui.inviteErrorLinked,
  };
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            start(async () => {
              const r = await acceptInvite({ inviteId });
              if (r.ok) router.push(`/tree/${r.ownerId}`);
              else setError(r.error);
            })
          }
          className={primary}
        >
          {ui.accept}
        </button>
        <button type="button" disabled={busy} onClick={() => start(async () => void (await declineInvite(inviteId)))} className={ghost}>
          {ui.decline}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {message[error]}
        </p>
      )}
    </div>
  );
}

/** Leave a tree I'm linked in, after a confirm shown in the page. */
export function LeaveTreeButton({ lang, treeId }: { lang: Lang; treeId: string }) {
  const ui = dictionaries[lang].ui;
  const [asking, setAsking] = useState(false);
  const [busy, start] = useTransition();
  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} className={ghost}>
        {ui.leaveTree}
      </button>
    );
  return (
    <div role="group" aria-label={ui.leaveTree} className="flex w-full flex-wrap items-center justify-end gap-2 rounded-xl bg-peach-soft px-3 py-2">
      <p className="min-w-0 flex-1 text-sm text-ink">{ui.leaveConfirm}</p>
      <button type="button" disabled={busy} onClick={() => setAsking(false)} className={ghost}>
        {ui.cancel}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => start(async () => void (await leaveTree(treeId)))}
        className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
      >
        {ui.leaveTree}
      </button>
    </div>
  );
}
