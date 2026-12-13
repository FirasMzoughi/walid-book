import { LegalPage } from "@/components/LegalPage";
import { getI18n } from "@/lib/locale";

// Public: Google's sign-in review reads this page without an account.
export async function generateMetadata() {
  return { title: (await getI18n()).t.privacy, robots: { index: true } };
}

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />;
}
