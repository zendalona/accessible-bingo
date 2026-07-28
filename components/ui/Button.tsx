import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "bg-accent text-paper",
  secondary: "bg-surface text-ink",
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
}

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`font-extrabold font-sans border-3 border-ink rounded shadow-hard cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
