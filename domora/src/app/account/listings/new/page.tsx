import { BecomePublisher } from "@/components/account/become-publisher";
import { ListingWizard } from "@/components/listing/listing-wizard";
import { getAccount, isPublisher } from "@/lib/data/account";
import { defaultListingValues } from "@/lib/validation/listing";

export const metadata = { title: "Нове оголошення" };

export default async function NewListingPage() {
  const { userId, profile } = await getAccount();
  return (
    <div>
      <h1 className="mb-8 font-serif text-4xl tracking-tight">Нове оголошення</h1>
      {isPublisher(profile.role) ? (
        <ListingWizard mode="create" userId={userId} initialValues={defaultListingValues(profile.role === "realtor" ? "agency" : "owner")} />
      ) : (
        <BecomePublisher />
      )}
    </div>
  );
}
