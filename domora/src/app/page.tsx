import { Benefits } from "@/components/home/benefits";
import { Cities } from "@/components/home/cities";
import { Faq } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { ListingsSection } from "@/components/home/listings-section";
import { OwnersCta } from "@/components/home/owners-cta";
import { fetchHomeListings } from "@/lib/data/properties";

// Публічні дані кешуються на 5 хвилин
export const revalidate = 300;

export default async function HomePage() {
  const [featured, latest] = await Promise.all([fetchHomeListings("popular", 3), fetchHomeListings("newest", 6)]);

  return (
    <>
      {!featured.configured && process.env.NODE_ENV !== "production" && (
        <div className="bg-amber-100 px-5 py-2 text-center text-sm text-amber-900">
          Supabase ще не підключено: додай NEXT_PUBLIC_SUPABASE_URL і NEXT_PUBLIC_SUPABASE_ANON_KEY у .env.local
        </div>
      )}
      <Hero />
      <Cities />
      <ListingsSection
        id="featured"
        eyebrow="Добірка"
        title="Рекомендовані квартири"
        href="/catalog?sort=popular"
        items={featured.items}
        failed={featured.failed}
      />
      <Benefits />
      <ListingsSection
        id="new"
        eyebrow="Щойно додані"
        title="Нові оголошення"
        href="/catalog?sort=newest"
        items={latest.items}
        failed={latest.failed}
      />
      <HowItWorks />
      <OwnersCta />
      <Faq />
    </>
  );
}
