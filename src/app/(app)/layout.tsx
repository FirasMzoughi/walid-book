import { Header } from "@/components/Header";
import { requireUser } from "@/lib/auth";

// Each page still checks access itself; this layout only draws the frame.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <Header user={user} />
      <main className="container">{children}</main>
    </>
  );
}
