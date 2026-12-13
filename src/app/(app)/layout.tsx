import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";
import { getUser } from "@/lib/auth";
import { getI18n } from "@/lib/locale";

// Each page checks access itself (requireUser / requireAdmin); this layout only draws the frame.
// Signed out, the only page that renders is the home page, which then shows the public landing
// with its own frame.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) return children;
  const { t } = await getI18n();
  return (
    <>
      <Header user={user} />
      <main className="container">{children}</main>
      <SiteFooter t={t} />
    </>
  );
}
