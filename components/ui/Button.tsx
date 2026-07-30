import type { ButtonHTMLAttributes, Ref } from "react";

const variants = {
  primary: "bg-accent text-paper",
  secondary: "bg-surface text-ink",
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  ref?: Ref<HTMLButtonElement>;
  /**
   * Unavailable, but still reachable by Tab and announced. Native `disabled`
   * drops a button out of the tab order entirely, so a blind user never learns
   * it exists or why it cannot be used — prefer this for buttons that become
   * available once the user fills something in. The click handler still fires:
   * the caller decides what to say about why nothing happened.
   */
  softDisabled?: boolean;
}

// Unavailable buttons are dimmed by SWAPPING colours, never with opacity.
// Opacity would drop the label to roughly 2.4:1 against the page, and a
// softDisabled button stays in the tab order — so it gets no exemption from
// the WCAG AA contrast requirement. Canvas + ink-soft clears it at ~7.9:1.
const UNAVAILABLE =
  "bg-canvas text-ink-soft border-ink-soft shadow-none cursor-not-allowed";

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  softDisabled = false,
  disabled,
  ...props
}: ButtonProps) {
  const unavailable = softDisabled || disabled === true;
  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={softDisabled || undefined}
      className={`font-extrabold font-sans border-3 rounded ${
        unavailable ? UNAVAILABLE : `border-ink shadow-hard cursor-pointer ${variants[variant]}`
      } ${className}`}
      {...props}
    />
  );
}
