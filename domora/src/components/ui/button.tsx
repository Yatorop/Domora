import Link from "next/link";
import { cn } from "@/lib/utils";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const variants = {
  primary: "bg-accent text-white hover:bg-accent-hover",
  secondary: "border border-line bg-surface text-foreground hover:border-foreground/30",
  ghost: "text-foreground hover:bg-foreground/5",
  inverse: "bg-white text-accent hover:bg-accent-soft",
} as const;

const sizes = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-6 text-sm",
  lg: "h-14 px-8 text-base",
} as const;

type Style = { variant?: keyof typeof variants; size?: keyof typeof sizes; className?: string };

export function buttonStyles({ variant = "primary", size = "md", className }: Style = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant,
  size,
  className,
  ...props
}: Style & React.ComponentProps<"button">) {
  return <button className={buttonStyles({ variant, size, className })} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: Style & React.ComponentProps<typeof Link>) {
  return <Link className={buttonStyles({ variant, size, className })} {...props} />;
}
