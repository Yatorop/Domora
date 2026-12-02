import { cn } from "@/lib/utils";

type FieldProps = { label: string; error?: string; hint?: string } & React.ComponentProps<"input">;

export function Field({ label, error, hint, className, ...props }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input
        aria-invalid={error ? true : undefined}
        className={cn(
          "h-12 w-full rounded-xl border bg-surface px-4 text-base outline-none transition-colors placeholder:text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20",
          error ? "border-red-500" : "border-line",
          className,
        )}
        {...props}
      />
      {error ? (
        <span role="alert" className="mt-1.5 block text-sm text-red-600">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1.5 block text-sm text-muted">{hint}</span>
      ) : null}
    </label>
  );
}
