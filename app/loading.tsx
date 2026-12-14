import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <main className="loading-page" aria-label="Loading page">
    <Skeleton className="loading-mark" />
    <section className="loading-hero"><div className="loading-copy"><Skeleton className="h-3 w-28" /><Skeleton className="wide" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-11 w-40 rounded-full" /><span className="loading-status"><i />Preparing your storefront</span></div></section>
    <div className="loading-grid">{Array.from({ length: 4 }, (_, index) => <div className="loading-product" key={index}><Skeleton className="loading-card" /><Skeleton className="h-3 w-3/4" /><Skeleton className="h-3 w-1/2" /></div>)}</div>
  </main>;
}
