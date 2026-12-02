import Link from "next/link";

type Props = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: { text: string; href: string; label: string };
};

export function AuthCard({ title, subtitle, children, footer }: Props) {
  return (
    <div className="w-full max-w-md">
      <h1 className="font-serif text-4xl tracking-tight">{title}</h1>
      {subtitle && <p className="mt-2 text-foreground/70">{subtitle}</p>}
      <div className="mt-8">{children}</div>
      {footer && (
        <p className="mt-8 text-center text-sm text-muted">
          {footer.text}{" "}
          <Link href={footer.href} className="font-medium text-accent underline-offset-4 hover:underline">
            {footer.label}
          </Link>
        </p>
      )}
    </div>
  );
}

export function FormMessage({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={
        kind === "error"
          ? "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
          : "rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent"
      }
    >
      {children}
    </p>
  );
}
