import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { Container } from "@/components/ui/container";
import { getAccount } from "@/lib/data/account";

export const metadata: Metadata = { title: "Адмін-панель", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Перевірка ролі на сервері. Не-адміністратор бачить 404, а не «Доступ заборонено».
  const { profile } = await getAccount();
  if (profile.role !== "admin") notFound();

  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-6 font-serif text-4xl tracking-tight">Адмін-панель</h1>
      <AdminNav />
      {children}
    </Container>
  );
}
