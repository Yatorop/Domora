import { notFound } from "next/navigation";
import { ListingWizard } from "@/components/listing/listing-wizard";
import { getAccount } from "@/lib/data/account";
import { getProperty } from "@/lib/data/property";
import { storageUrl } from "@/lib/data/properties";
import { createClient } from "@/lib/supabase/server";
import type { Photo } from "@/lib/listing/save";
import { propertyToForm } from "@/lib/validation/listing";

export const metadata = { title: "Редагування оголошення" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId, profile } = await getAccount();
  const property = await getProperty(id);
  if (!property || (property.owner_id !== userId && profile.role !== "admin")) notFound();

  const supabase = await createClient();
  const { data: loc } = await supabase.rpc("get_property_location", { p_property_id: id });
  const coords = ((loc ?? []) as { lat: number; lng: number }[])[0] ?? null;

  const photos: Photo[] = [...property.property_images]
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.position - b.position)
    .flatMap((i) => {
      const url = storageUrl(i.storage_path);
      return url ? [{ key: i.id, id: i.id, path: i.storage_path, url }] : [];
    });

  return (
    <div>
      <h1 className="mb-8 font-serif text-4xl tracking-tight">Редагування</h1>
      <ListingWizard
        mode="edit"
        userId={property.owner_id}
        listingId={property.id}
        initialValues={propertyToForm(property, coords)}
        initialPhotos={photos}
        currentStatus={property.status}
      />
    </div>
  );
}
