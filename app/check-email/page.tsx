import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { nextParam } from "@/lib/auth-pages";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export default async function CheckEmailPage({ searchParams }: PageProps<"/check-email">) {
  const next = await nextParam(searchParams);
  const lang = await getLang();
  const d = dictionaries[lang];
  return (
    <AuthShell d={d} lang={lang} title={d.ui.checkEmailTitle}>
      <p className="text-sm leading-relaxed">{d.ui.checkEmailBody}</p>
      <p className="mt-5 text-center text-sm">
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-muted underline-offset-2 hover:underline">
          {d.ui.login}
        </Link>
      </p>
    </AuthShell>
  );
}
