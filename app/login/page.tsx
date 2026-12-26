import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/forms";
import { googleMode } from "@/lib/auth";
import { nextParam, redirectIfSignedIn } from "@/lib/auth-pages";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = await nextParam(searchParams);
  await redirectIfSignedIn(next);
  const lang = await getLang();
  const d = dictionaries[lang];
  return (
    <AuthShell d={d} lang={lang} title={d.ui.login}>
      <Suspense>
        <LoginForm lang={lang} google={googleMode} next={next} />
      </Suspense>
    </AuthShell>
  );
}
