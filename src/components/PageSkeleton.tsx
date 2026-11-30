import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder shaped like a typical page (header, stat cards, list) shown while data loads. */
export function PageSkeleton() {
  return (
    <div className="pb-10" role="status" aria-busy="true" aria-label="Loading">
      <div className="px-5 md:px-8 pt-8 pb-6 space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="px-5 md:px-8 space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
