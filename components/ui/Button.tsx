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

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  softDisabled = false,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-disabled={softDisabled || undefined}
      className={`font-extrabold font-sans border-3 border-ink rounded shadow-hard cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${softDisabled ? "opacity-45 cursor-not-allowed" : ""} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
