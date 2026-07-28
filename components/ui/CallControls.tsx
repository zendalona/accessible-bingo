import { Button } from "./Button";

// Number entry + confirm strip (screens 1d desktop / 1f mobile).
// Confirm is an inline strip, never a focus-stealing modal.
export function CallControls({
  value,
  showConfirm = true,
  compact = false,
}: {
  value: string;
  showConfirm?: boolean;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex gap-2.5">
        <input
          aria-label="Number to call"
          defaultValue={value}
          className="w-[88px] h-14 text-2xl font-bold font-mono text-center border-3 border-ink rounded bg-surface text-ink"
        />
        <Button className="flex-1 h-14 text-lg shadow-hard-sm">
          Call number
        </Button>
        <Button
          variant="secondary"
          aria-label="Speak the number"
          className="w-14 h-14 text-xl shadow-hard-sm"
        >
          🎙
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[640px] flex flex-col gap-3.5">
      <div className="flex gap-4 items-stretch">
        <input
          aria-label="Number to call"
          defaultValue={value}
          className="w-[140px] h-16 text-[30px] font-bold font-mono text-center border-3 border-ink rounded bg-surface text-ink"
        />
        <Button className="flex-1 h-16 text-[22px]">Call number</Button>
        <Button variant="secondary" className="h-16 px-5 text-xl">
          🎙 Speak it
        </Button>
      </div>
      {showConfirm && (
        <div className="flex items-center gap-5 border-5 border-accent rounded bg-surface px-5 py-3">
          <span className="text-[22px] font-extrabold">Call {value}?</span>
          <Button className="h-[52px] px-7 text-[19px]">Confirm</Button>
          <Button variant="secondary" className="h-[52px] px-6 text-[19px]">
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
