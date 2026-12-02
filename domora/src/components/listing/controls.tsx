import { cn } from "@/lib/utils";

const base =
  "w-full rounded-xl border bg-surface text-base outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20";

type Common = { label: string; error?: string; hint?: string };

function Message({ error, hint }: Pick<Common, "error" | "hint">) {
  if (error)
    return (
      <span role="alert" className="mt-1.5 block text-sm text-red-600">
        {error}
      </span>
    );
  return hint ? <span className="mt-1.5 block text-sm text-muted">{hint}</span> : null;
}

export function SelectField({ label, error, hint, className, children, ...props }: Common & React.ComponentProps<"select">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <select aria-invalid={error ? true : undefined} className={cn(base, "h-12 px-3", error ? "border-red-500" : "border-line", className)} {...props}>
        {children}
      </select>
      <Message error={error} hint={hint} />
    </label>
  );
}

export function TextareaField({ label, error, hint, className, ...props }: Common & React.ComponentProps<"textarea">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <textarea aria-invalid={error ? true : undefined} className={cn(base, "p-4", error ? "border-red-500" : "border-line", className)} {...props} />
      <Message error={error} hint={hint} />
    </label>
  );
}

export function ToggleField({ label, className, ...props }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm transition-colors has-[:checked]:border-accent has-[:checked]:bg-accent-soft",
        className,
      )}
    >
      <input type="checkbox" className="size-5 accent-[var(--accent)]" {...props} />
      {label}
    </label>
  );
}

export function StepHeading({ title, text }: { title: string; text?: string }) {
  return (
    <div className="mb-8">
      <h2 className="font-serif text-3xl tracking-tight md:text-4xl">{title}</h2>
      {text && <p className="mt-2 text-foreground/70">{text}</p>}
    </div>
  );
}

export function RadioCard({
  title,
  text,
  icon,
  ...props
}: { title: string; text?: string; icon?: React.ReactNode } & React.ComponentProps<"input">) {
  return (
    <label className="cursor-pointer">
      <input type="radio" className="peer sr-only" {...props} />
      <span className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-foreground/30 peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
        {icon && <span className="text-accent">{icon}</span>}
        <span className="font-medium">{title}</span>
        {text && <span className="text-sm text-muted">{text}</span>}
      </span>
    </label>
  );
}
