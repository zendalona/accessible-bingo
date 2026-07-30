import { requireUser } from "@/lib/auth/user";
import { RoomView } from "./RoomView";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const room = decodeURIComponent(code);
  // Following a room link while signed out lands on the login form and comes
  // straight back here afterwards.
  const user = await requireUser(`/room/${code}`);
  return <RoomView code={room} user={user} />;
}
