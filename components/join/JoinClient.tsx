"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { acceptInvite, type AcceptResult } from "@/app/actions/members";
import { Button, Notice } from "@/components/auth/AuthShell";
import { dictionaries } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

type Failed = Extract<AcceptResult, { ok: false }>["error"];

/** "Yes, that's me" / "That's not me" on a join link. */
export function JoinButtons({ lang, token }: { lang: Lang; token: string }) {
  const ui = dictionaries[lang].ui;
  const router = useRouter();
  const [error, setError] = useState<Failed | null>(null);
  const [busy, start] = useTransition();

  const message: Record<Failed, string> = {
    invalid: ui.joinInvalid,
    member: ui.joinAlreadyMember,
    own: ui.joinOwnTree,
    admin: ui.inviteErrorAdmin,
    linked: ui.inviteErrorLinked,
  };

  return (
    <>
      {error && <Notice kind="error">{message[error]}</Notice>}
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          disabled={busy}
          onClick={() =>
            start(async () => {
              const r = await acceptInvite({ token });
              if (r.ok) router.push(`/tree/${r.ownerId}`);
              else setError(r.error);
            })
          }
        >
          {ui.joinConfirm}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={() => router.push("/")}>
          {ui.joinNotMe}
        </Button>
      </div>
    </>
  );
}
