import { requireUser } from "@/lib/auth/user";
import { HomeView } from "./HomeView";

// Authenticated here, on the server, before anything renders. proxy.ts also
// redirects unauthenticated traffic, but this is the check that actually
// guarantees it — a proxy matcher is a routing rule, not a security boundary.
export default async function Home() {
  const user = await requireUser("/");
  return <HomeView user={user} />;
}
