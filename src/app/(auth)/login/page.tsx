import { redirect } from "next/navigation";
import { login } from "@/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/icons";
import { Field } from "@/components/ui";
import { getUser, hasUsers } from "@/lib/auth";
import { googleConfigured } from "@/lib/google";
import type { MessageKey } from "@/lib/i18n";
import { getI18n } from "@/lib/locale";

const ERRORS: MessageKey[] = ["notAllowed", "googleFailed", "googleNotConfigured"];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!hasUsers()) redirect("/setup");
  if (await getUser()) redirect("/");
  const { t } = await getI18n();
  const { error } = await searchParams;
  const message = ERRORS.find((key) => key === error);
  const google = googleConfigured();

  return (
    <>
      <div>
        <h1>{t.login}</h1>
        <p className="lede">{t.loginHint}</p>
      </div>

      {message && (
        <p className="alert" role="alert">
          <Icon.Alert />
          {t[message]}
        </p>
      )}
      {!google && !message && (
        <p className="alert" role="status">
          <Icon.Alert />
          {t.googleNotConfigured}
        </p>
      )}

      {/* A plain link: the sign-in starts with a full-page redirect to Google. */}
      <a
        href="/api/auth/google"
        className="btn btn-google btn-block"
        aria-disabled={!google}
        tabIndex={google ? undefined : -1}
      >
        <GoogleLogo />
        {t.continueWithGoogle}
      </a>

      <details className="admin-login">
        <summary>
          <Icon.Lock />
          {t.adminSignIn}
        </summary>
        <ActionForm action={login} submit={t.login} block>
          <Field label={t.username}>
            <input className="input" name="username" autoComplete="username" required dir="auto" />
          </Field>
          <Field label={t.password}>
            <input className="input" name="password" type="password" autoComplete="current-password" required />
          </Field>
        </ActionForm>
      </details>
    </>
  );
}

/** Google's "G" mark, as its sign-in branding guidelines require. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
