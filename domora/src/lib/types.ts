export type PropertyCardData = {
  id: string;
  title: string;
  city: string;
  district: string | null;
  street: string | null;
  propertyType: string;
  priceUah: number;
  rooms: number;
  areaTotal: number;
  floor: number | null;
  totalFloors: number | null;
  coverUrl: string | null;
  isFeatured: boolean;
};
