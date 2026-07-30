import { Announcer } from "@/components/ui/Announcer";
import { AuthLayout } from "@/components/auth/AuthLayout";

/**
 * The Announcer lives here rather than on each page so its live regions survive
 * navigation between /login, /signup and /forgot-password. Remounting them per
 * page would drop any announcement queued during the transition.
 */
export default function AuthGroupLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <AuthLayout>{children}</AuthLayout>
      <Announcer />
    </>
  );
}
