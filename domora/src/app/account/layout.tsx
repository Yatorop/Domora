import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";
import { Container } from "@/components/ui/container";
import { getAccount, isPublisher } from "@/lib/data/account";

export const metadata: Metadata = { title: "Кабінет", robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();
  const publisher = isPublisher(account.profile.role);
  const items = [
    { href: "/account/profile", label: "Профіль" },
    ...(publisher
      ? [
          { href: "/account/listings", label: "Мої оголошення" },
          { href: "/account/stats", label: "Статистика" },
        ]
      : []),
    { href: "/account/favorites", label: "Обране" },
    { href: "/account/saved-searches", label: "Збережені пошуки" },
    { href: "/account/history", label: "Історія переглядів" },
    { href: "/account/messages", label: "Повідомлення" },
    { href: "/account/notifications", label: "Сповіщення" },
  ];

  return (
    <Container className="py-8 md:py-12">
      <div className="grid gap-8 lg:grid-cols-[14rem_1fr] lg:gap-14">
        <AccountNav items={items} />
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}
