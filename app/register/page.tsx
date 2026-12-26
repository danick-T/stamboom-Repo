import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/forms";
import { googleMode } from "@/lib/auth";
import { nextParam, redirectIfSignedIn } from "@/lib/auth-pages";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const next = await nextParam(searchParams);
  await redirectIfSignedIn(next);
  const lang = await getLang();
  const d = dictionaries[lang];
  return (
    <AuthShell d={d} lang={lang} title={d.ui.register}>
      <RegisterForm lang={lang} google={googleMode} next={next} />
    </AuthShell>
  );
}
