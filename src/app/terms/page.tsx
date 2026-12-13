import { LegalPage } from "@/components/LegalPage";
import { getI18n } from "@/lib/locale";

export async function generateMetadata() {
  return { title: (await getI18n()).t.termsOfUse, robots: { index: true } };
}

export default function TermsPage() {
  return <LegalPage kind="terms" />;
}
