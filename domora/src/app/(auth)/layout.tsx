import { Container } from "@/components/ui/container";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Container className="flex min-h-[70vh] items-center justify-center py-12 md:py-20">{children}</Container>
  );
}
