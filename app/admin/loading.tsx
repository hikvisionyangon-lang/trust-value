import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return <main className="admin-canvas" aria-label="Loading studio">
    <div className="admin-page-heading"><div><Skeleton className="mb-3 h-3 w-32" /><Skeleton className="h-12 w-64" /></div><Skeleton className="h-10 w-24" /></div>
    <div className="metric-grid">{Array.from({ length: 4 }, (_, index) => <Skeleton className="h-32 rounded-2xl" key={index} />)}</div>
    <div className="overview-grid"><Skeleton className="h-72 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></div>
  </main>;
}
