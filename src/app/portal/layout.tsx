import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/SessionCookie";
import { PortalShell } from "@/components/PortalShell";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect("/login");
  }

  return (
    <PortalShell
      user={{
        fullName: session.fullName,
        email: session.email,
        role: session.role,
      }}
    >
      {children}
    </PortalShell>
  );
}
