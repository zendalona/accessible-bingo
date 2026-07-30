import { signOutAction } from "@/lib/auth/actions";

/**
 * Who you are, and how to stop being them. Home screen only — the room screens
 * keep their controls in one fixed group at a predictable place in the tab
 * order, and signing out mid-game is not a sensible way to leave a room.
 */
export function AccountBar({ username }: { username: string }) {
  return (
    <div className="flex items-center gap-4 text-base">
      <span>
        Signed in as <strong className="font-extrabold">{username}</strong>
      </span>
      <form action={signOutAction}>
        <button
          type="submit"
          className="text-base text-accent font-bold bg-transparent border-0 cursor-pointer p-0 hover:text-accent-strong"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
