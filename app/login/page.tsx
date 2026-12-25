import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/forms";
import { googleEnabled } from "@/lib/auth";
import { redirectIfSignedIn } from "@/lib/auth-pages";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export default async function LoginPage() {
  await redirectIfSignedIn();
  const lang = await getLang();
  const d = dictionaries[lang];
  return (
    <AuthShell d={d} lang={lang} title={d.ui.login}>
      <Suspense>
        <LoginForm lang={lang} google={googleEnabled} />
      </Suspense>
    </AuthShell>
  );
}
