import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/forms";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export default async function ForgotPasswordPage() {
  const lang = await getLang();
  const d = dictionaries[lang];
  return (
    <AuthShell d={d} lang={lang} title={d.ui.forgotPassword}>
      <ForgotForm lang={lang} />
    </AuthShell>
  );
}
