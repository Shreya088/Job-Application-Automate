import { useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react"
import { Shell } from "@/components/layout/Shell"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { SourceIcon } from "@/components/SourceIcon"
import { Target, Layers, Briefcase, Inbox, Activity, TrendingUp } from "lucide-react"

export default function Stats() {
  const { data: stats, isLoading } = useGetStats({ query: { queryKey: getGetStatsQueryKey() } })

  if (isLoading || !stats) {
    return (
      <Shell>
        <div className="p-8 max-w-6xl mx-auto flex items-center justify-center min-h-[50vh]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </Shell>
    )
  }

  const applicationRate = stats.totalJobs > 0 
    ? Math.round((stats.appliedJobs / (stats.appliedJobs + stats.passedJobs)) * 100) || 0 
    : 0

  return (
    <Shell>
      <div className="p-8 max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Performance Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of your hunting funnel.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Scraped</CardTitle>
              <Layers className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalJobs}</div>
              <p className="text-xs text-muted-foreground mt-1">
                <span className="text-primary font-medium">{stats.newJobs}</span> awaiting review
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Applied</CardTitle>
              <Briefcase className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.appliedJobs}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {applicationRate}% approval rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Passed</CardTitle>
              <Inbox className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.passedJobs}</div>
              <p className="text-xs text-muted-foreground mt-1">Declined opportunities</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Avg Match Score</CardTitle>
              <Activity className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.avgMatchScore ? `${Math.round(stats.avgMatchScore)}%` : 'N/A'}</div>
              <p className="text-xs text-muted-foreground mt-1">Across all scraped jobs</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-8 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_350px]">
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" /> Top Matches in Queue
              </CardTitle>
              <CardDescription>High-scoring jobs waiting to be swiped.</CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              {stats.topMatchJobs && stats.topMatchJobs.length > 0 ? (
                <div className="space-y-4">
                  {stats.topMatchJobs.map(job => (
                    <div key={job.id} className="flex items-start justify-between gap-4 rounded-lg border p-4 bg-muted/20">
                      <div className="space-y-1">
                        <h4 className="font-semibold leading-none">{job.title}</h4>
                        <p className="text-sm text-muted-foreground">{job.company}</p>
                      </div>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold shadow-sm">
                        {job.matchScore}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-full min-h-[200px] items-center justify-center rounded-lg border border-dashed text-muted-foreground">
                  No pending top matches.
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>By Source</CardTitle>
              <CardDescription>Where your pipeline comes from.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {stats.bySource && stats.bySource.length > 0 ? stats.bySource.map(item => {
                const percent = Math.round((item.count / stats.totalJobs) * 100)
                return (
                  <div key={item.source} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 font-medium capitalize">
                        <SourceIcon type={item.source as any} className="h-4 w-4" />
                        {item.source}
                      </div>
                      <span className="text-muted-foreground">{item.count} ({percent}%)</span>
                    </div>
                    <Progress value={percent} className="h-2" />
                  </div>
                )
              }) : (
                <p className="text-sm text-muted-foreground text-center py-4">No source data yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Shell>
  )
}
