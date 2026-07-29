import { useListJobs, getListJobsQueryKey, useApplyJob } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Shell } from "@/components/layout/Shell"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SourceIcon } from "@/components/SourceIcon"
import { Building2, MapPin, Undo2, XCircle } from "lucide-react"

export default function Passed() {
  const queryClient = useQueryClient()
  const { data, isLoading } = useListJobs(
    { status: "passed", limit: 100 }, 
    { query: { queryKey: getListJobsQueryKey({ status: "passed" }) } }
  )
  
  const applyJob = useApplyJob()

  const handleUnpass = (id: number) => {
    // Actually apply it instead of just putting it back to queue
    applyJob.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListJobsQueryKey({ status: "passed" }) })
        queryClient.invalidateQueries({ queryKey: getListJobsQueryKey({ status: "applied" }) })
      }
    })
  }

  return (
    <Shell>
      <div className="p-8 max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Passed Jobs</h1>
          <p className="text-muted-foreground mt-1">Review the roles you swiped left on.</p>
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
              <Card key={job.id} className="flex flex-col group overflow-hidden border bg-muted/20 opacity-80 transition-opacity hover:opacity-100">
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="space-y-1">
                      <h3 className="font-semibold text-lg leading-tight line-clamp-2 text-foreground/80">
                        {job.title}
                      </h3>
                      <div className="flex items-center text-muted-foreground text-sm gap-1.5">
                        <Building2 className="h-3.5 w-3.5" />
                        <span className="truncate">{job.company}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-auto pt-4 flex flex-wrap gap-2">
                    <Badge variant="outline" className="flex items-center gap-1 border-muted-foreground/20 text-muted-foreground">
                      <SourceIcon type={job.sourceType} className="h-3 w-3" />
                      <span className="capitalize">{job.sourceType}</span>
                    </Badge>
                    {job.location && (
                      <Badge variant="outline" className="border-muted-foreground/20 text-muted-foreground">
                        <MapPin className="h-3 w-3 mr-1" />
                        {job.location}
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="p-4 pt-0">
                  <Button 
                    variant="outline" 
                    className="w-full gap-2 border-primary/20 text-primary hover:bg-primary hover:text-white"
                    onClick={() => handleUnpass(job.id)}
                    disabled={applyJob.isPending}
                  >
                    <Undo2 className="h-4 w-4" /> Move to Applied
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center opacity-70">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <XCircle className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold">No passed jobs</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              Jobs you swipe left on will appear here in case you change your mind.
            </p>
          </div>
        )}
      </div>
    </Shell>
  )
}
