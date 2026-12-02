import { ProfileForm } from "@/components/account/profile-form";
import { getAccount } from "@/lib/data/account";

export default async function ProfilePage() {
  const { userId, email, profile } = await getAccount();
  return (
    <div>
      <h1 className="mb-8 font-serif text-4xl tracking-tight">Профіль</h1>
      <ProfileForm
        userId={userId}
        role={profile.role}
        email={email}
        initial={{ fullName: profile.full_name, phone: profile.phone ?? "", agencyName: profile.agency_name ?? "" }}
      />
    </div>
  );
}
