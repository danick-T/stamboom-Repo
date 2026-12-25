import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetForm } from "@/components/auth/forms";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";

export default async function ResetPasswordPage() {
  const lang = await getLang();
  const d = dictionaries[lang];
  return (
    <AuthShell d={d} lang={lang} title={d.ui.setNewPassword}>
      <Suspense>
        <ResetForm lang={lang} />
      </Suspense>
    </AuthShell>
  );
}
