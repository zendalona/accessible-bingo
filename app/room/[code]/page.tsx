import { RoomView } from "./RoomView";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const displayCode = decodeURIComponent(code)
    .replace(/[-_]+/g, " ")
    .toUpperCase();
  return <RoomView code={displayCode} />;
}
