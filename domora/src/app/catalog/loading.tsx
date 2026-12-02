import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

export default function CatalogLoading() {
  return (
    <Container className="py-8 md:py-12" aria-busy="true">
      <Skeleton className="mb-3 h-12 w-72" />
      <Skeleton className="mb-10 h-5 w-32" />
      <div className="grid gap-8 lg:grid-cols-[18rem_1fr] lg:gap-12">
        <Skeleton className="hidden h-[32rem] lg:block" />
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="aspect-[4/3] rounded-3xl" />
              <Skeleton className="mt-4 h-7 w-32" />
              <Skeleton className="mt-2 h-5 w-full" />
              <Skeleton className="mt-2 h-4 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}
