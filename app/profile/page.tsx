import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { AuthShell } from "@/components/auth/AuthShell";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { AppHeader } from "@/components/nav/AppHeader";
import { AboutForm } from "@/components/profile/AboutForm";
import { isAdmin } from "@/lib/access";
import { dictionaries } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { navCounts } from "@/lib/nav";
import { splitName } from "@/lib/profile";
import { requireAccount } from "@/lib/session";
import { safeNext } from "@/lib/validate";

/** The range the birth date picker offers: today back to 130 years ago. */
function dateRange() {
  const today = new Date().toISOString().slice(0, 10);
  return { max: today, min: `${Number(today.slice(0, 4)) - 130}${today.slice(4)}` };
}

export default async function ProfilePage(props: PageProps<"/profile">) {
  const me = await requireAccount();
  const lang = await getLang();
  const d = dictionaries[lang];
  const next = safeNext((await props.searchParams).next);
  const guess = splitName(me.name);
  const initial = { username: me.username ?? "", firstName: me.firstName ?? guess.first, lastName: me.lastName ?? guess.last };

  // First visit: only the username and name, in the small sign-up card.
  if (!me.username) {
    return (
      <AuthShell d={d} lang={lang} title={d.ui.profileChoose}>
        <ProfileForm lang={lang} initial={initial} first next={next} />
      </AuthShell>
    );
  }

  // The session does not carry the "about me" fields: read them here (only the picture's date, not the picture).
  const [[about], [photo], counts] = await Promise.all([
    db
      .select({ birthDate: schema.user.birthDate, school: schema.user.school, city: schema.user.city, bio: schema.user.bio })
      .from(schema.user)
      .where(eq(schema.user.id, me.id))
      .limit(1),
    db
      .select({ updatedAt: schema.profilePhoto.updatedAt })
      .from(schema.profilePhoto)
      .where(eq(schema.profilePhoto.userId, me.id))
      .limit(1),
    navCounts(me.id),
  ]);
  const range = dateRange();
  const card = "relative rounded-2xl border border-line bg-card p-5 shadow-[0_18px_40px_-28px_rgba(15,69,55,0.45)] sm:p-6";
  const accent = <span aria-hidden className="absolute inset-x-6 top-0 h-1 rounded-b-full bg-gradient-to-r from-leaf-light via-leaf to-peach" />;

  return (
    <>
      <AppHeader lang={lang} active={null} counts={counts} admin={isAdmin(me)} viewerName={me.name} />
      <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8">
        <section className={card}>
          {accent}
          <h1 className="mb-5 font-display text-2xl text-forest">{d.ui.profileTitle}</h1>
          <ProfileForm lang={lang} initial={initial} first={false} next={next} />
        </section>
        <section className={card}>
          {accent}
          <h2 className="mb-5 font-display text-xl text-forest">{d.ui.aboutTitle}</h2>
          <AboutForm
            lang={lang}
            userId={me.id}
            initial={{ birthDate: about?.birthDate ?? null, school: about?.school ?? null, city: about?.city ?? null, bio: about?.bio ?? null }}
            photoVersion={photo ? photo.updatedAt.getTime() : null}
            minDate={range.min}
            maxDate={range.max}
          />
        </section>
      </main>
    </>
  );
}
