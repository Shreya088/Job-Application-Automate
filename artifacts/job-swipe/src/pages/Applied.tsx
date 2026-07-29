import { useListJobs, getListJobsQueryKey } from "@workspace/api-client-react"
import { Shell } from "@/components/layout/Shell"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { SourceIcon } from "@/components/SourceIcon"
import { ExternalLink, Building2, MapPin, Calendar } from "lucide-react"

export default function Applied() {
  const { data, isLoading } = useListJobs(
    { status: "applied", limit: 100 }, 
    { query: { queryKey: getListJobsQueryKey({ status: "applied" }) } }
  )

  return (
    <Shell>
      <div className="p-8 max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Applied Jobs</h1>
          <p className="text-muted-foreground mt-1">Track the roles you've swiped right on.</p>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1,2,3].map(i => (
              <div key={i} className="h-[200px] rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : data?.jobs && data.jobs.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.jobs.map(job => (
              <Card key={job.id} className="flex flex-col group overflow-hidden border-2 transition-all hover:border-primary/30 hover:shadow-md">
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="space-y-1">
                      <h3 className="font-semibold text-lg leading-tight line-clamp-2" title={job.title}>
                        {job.title}
                      </h3>
                      <div className="flex items-center text-muted-foreground text-sm gap-1.5">
                        <Building2 className="h-3.5 w-3.5" />
                        <span className="truncate">{job.company}</span>
                      </div>
                    </div>
                    {job.matchScore !== null && (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
                        {job.matchScore}
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-auto pt-4 flex flex-wrap gap-2">
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <SourceIcon type={job.sourceType} className="h-3 w-3" />
                      <span className="capitalize">{job.sourceType}</span>
                    </Badge>
                    {job.location && (
                      <Badge variant="outline" className="text-muted-foreground">
                        <MapPin className="h-3 w-3 mr-1" />
                        {job.location}
                      </Badge>
                    )}
                  </div>
                </div>
                
                <a 
                  href={job.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-muted/50 py-3 text-sm font-medium text-foreground hover:bg-primary hover:text-white transition-colors border-t"
                >
                  View Listing <ExternalLink className="h-4 w-4" />
                </a>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Calendar className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold">No applications yet</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              Jobs you swipe right on will appear here. Head over to the swipe view to start reviewing matches.
            </p>
          </div>
        )}
      </div>
    </Shell>
  )
}
