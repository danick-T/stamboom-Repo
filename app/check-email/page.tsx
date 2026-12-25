import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export default async function CheckEmailPage() {
  const lang = await getLang();
  const d = dictionaries[lang];
  return (
    <AuthShell d={d} lang={lang} title={d.ui.checkEmailTitle}>
      <p className="text-sm leading-relaxed">{d.ui.checkEmailBody}</p>
      <p className="mt-5 text-center text-sm">
        <Link href="/login" className="text-muted underline-offset-2 hover:underline">
          {d.ui.login}
        </Link>
      </p>
    </AuthShell>
  );
}
