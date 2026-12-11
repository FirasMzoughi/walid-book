import { redirect } from "next/navigation";
import { setupAdmin } from "@/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { Field } from "@/components/ui";
import { hasUsers } from "@/lib/auth";
import { getI18n } from "@/lib/locale";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if (hasUsers()) redirect("/login");
  const { t } = await getI18n();

  return (
    <>
      <div>
        <h1>{t.setupTitle}</h1>
        <p className="lede">{t.setupHint}</p>
      </div>
      <ActionForm action={setupAdmin} submit={t.create} block>
        <Field label={t.fullName}>
          <input className="input" name="name" required maxLength={80} dir="auto" autoFocus />
        </Field>
        <Field label={t.email} hint={t.emailHint}>
          <input className="input" name="email" type="email" required dir="ltr" placeholder="name@gmail.com" />
        </Field>
        <Field label={t.username}>
          <input className="input" name="username" autoComplete="username" required dir="auto" />
        </Field>
        <Field label={t.fallbackPassword} hint={`${t.fallbackHint} ${t.shortPassword}`}>
          <input className="input" name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
      </ActionForm>
    </>
  );
}
