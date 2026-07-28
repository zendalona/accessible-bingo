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
          className="w-[80px] h-12 text-xl font-bold font-mono text-center border-3 border-ink rounded bg-surface text-ink"
        />
        <Button className="flex-1 h-12 text-base shadow-hard-sm">
          Call number
        </Button>
        <Button
          variant="secondary"
          aria-label="Speak the number"
          className="w-12 h-12 text-lg shadow-hard-sm"
        >
          🎙
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[600px] flex flex-col gap-2.5">
      <div className="flex gap-3 items-stretch">
        <input
          aria-label="Number to call"
          defaultValue={value}
          className="w-[110px] h-12 text-2xl font-bold font-mono text-center border-3 border-ink rounded bg-surface text-ink"
        />
        <Button className="flex-1 h-12 text-lg">Call number</Button>
        <Button variant="secondary" className="h-12 px-4 text-base">
          🎙 Speak it
        </Button>
      </div>
      {showConfirm && (
        <div className="flex items-center gap-4 border-5 border-accent rounded bg-surface px-4 py-2">
          <span className="text-lg font-extrabold">Call {value}?</span>
          <Button className="h-10 px-5 text-base">Confirm</Button>
          <Button variant="secondary" className="h-10 px-4 text-base">
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
