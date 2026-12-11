import Link from "next/link";
import { getI18n } from "@/lib/locale";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <main className="center-page">
      <span className="big-number">404</span>
      <h1>{t.notFound}</h1>
      <p className="lede">{t.notFoundHint}</p>
      <Link className="btn btn-primary" href="/">
        {t.library}
      </Link>
    </main>
  );
}
