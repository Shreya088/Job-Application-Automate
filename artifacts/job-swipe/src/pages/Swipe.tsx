import { useState, useEffect, useRef, useCallback } from "react"
import { motion, useMotionValue, useTransform } from "framer-motion"
import { useQueryClient } from "@tanstack/react-query"
import {
  useListJobs,
  getListJobsQueryKey,
  useApplyJob,
  usePassJob,
  useTriggerScrape,
  useGetPreferences,
  Job
} from "@workspace/api-client-react"
import { Shell } from "@/components/layout/Shell"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { SourceIcon } from "@/components/SourceIcon"
import { Briefcase, Building2, MapPin, DollarSign, Target, X, Check, Search, Filter, RefreshCw } from "lucide-react"

const MIN_SCORE = 70

export default function Swipe() {
  const queryClient = useQueryClient()
  const { data, isLoading, refetch } = useListJobs(
    { status: "new", minMatchScore: MIN_SCORE },
    {
      query: {
        queryKey: getListJobsQueryKey({ status: "new", minMatchScore: MIN_SCORE }),
        // Auto-refresh every 2 minutes to pick up background scrape results
        refetchInterval: 2 * 60 * 1000,
        refetchIntervalInBackground: false,
      }
    }
  )

  const { data: preferences } = useGetPreferences()

  const [localJobs, setLocalJobs] = useState<Job[]>([])
  const [isScrapeOpen, setIsScrapeOpen] = useState(false)
  const initialized = useRef(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const applyMutation = useApplyJob()
  const passMutation = usePassJob()

  // Sync server data into local swipe queue — don't overwrite while user is swiping
  useEffect(() => {
    if (!data?.jobs) return
    const filtered = data.jobs.filter(j => (j.matchScore ?? 0) >= MIN_SCORE)
    if (!initialized.current) {
      setLocalJobs(filtered)
      initialized.current = true
    } else if (localJobs.length === 0) {
      setLocalJobs(filtered)
    }
  }, [data?.jobs])

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    await refetch()
    setIsRefreshing(false)
  }, [refetch])

  const handleApply = useCallback((job: Job) => {
    window.open(job.url, '_blank', 'noopener,noreferrer')
    setLocalJobs(prev => prev.slice(1))
    applyMutation.mutate({ id: job.id }, {
      onSuccess: () => { if (localJobs.length < 5) refetch() }
    })
  }, [applyMutation, localJobs.length, refetch])

  const handlePass = useCallback((job: Job) => {
    setLocalJobs(prev => prev.slice(1))
    passMutation.mutate({ id: job.id }, {
      onSuccess: () => { if (localJobs.length < 5) refetch() }
    })
  }, [passMutation, localJobs.length, refetch])

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (localJobs.length === 0 || isScrapeOpen) return
      const job = localJobs[0]
      if (e.key === "ArrowRight") handleApply(job)
      else if (e.key === "ArrowLeft") handlePass(job)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [localJobs, handleApply, handlePass, isScrapeOpen])

  return (
    <Shell>
      {/* Refresh indicator */}
      <div className="absolute top-4 right-4 z-20">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          title="Refresh job list"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <div className="flex h-[100dvh] flex-col items-center justify-center p-4">
        {isLoading && localJobs.length === 0 ? (
          <div className="flex flex-col items-center space-y-4">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-sm text-muted-foreground font-medium animate-pulse">Loading jobs…</p>
          </div>
        ) : localJobs.length > 0 ? (
          <>
            <p className="mb-3 text-xs text-muted-foreground font-medium">
              {localJobs.length} job{localJobs.length !== 1 ? "s" : ""} · ≥{MIN_SCORE}% match · auto-refreshes every 2 min
            </p>
            <div className="relative w-full max-w-md h-[600px]">
              {localJobs.slice(0, 3).reverse().map((job, index, arr) => {
                const isTop = index === arr.length - 1
                return (
                  <SwipeCard
                    key={job.id}
                    job={job}
                    isTop={isTop}
                    index={arr.length - 1 - index}
                    onApply={() => handleApply(job)}
                    onPass={() => handlePass(job)}
                  />
                )
              })}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-6 text-center animate-in fade-in zoom-in duration-300">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-muted">
              <Search className="h-10 w-10 text-muted-foreground" />
            </div>
            <div className="space-y-2 max-w-sm">
              <h2 className="text-2xl font-bold tracking-tight">No matches yet</h2>
              <p className="text-muted-foreground text-sm">
                Only IT/Engineering roles with ≥{MIN_SCORE}% resume match are shown.
                Trigger a scrape to find new jobs.
              </p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
                <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button size="lg" className="h-12 px-8 text-base shadow-lg" onClick={() => setIsScrapeOpen(true)}>
                Scrape Jobs
              </Button>
            </div>
          </div>
        )}
      </div>

      <ScrapeDialog
        open={isScrapeOpen}
        onOpenChange={setIsScrapeOpen}
        defaultKeywords={preferences?.jobTitle || ""}
        defaultLocation={preferences?.location || ""}
        onSuccess={() => {
          setIsScrapeOpen(false)
          setTimeout(() => refetch(), 3000)
        }}
      />
    </Shell>
  )
}

// ---------------------------------------------------------------------------
// Swipe card
// ---------------------------------------------------------------------------
function SwipeCard({
  job, isTop, index, onApply, onPass
}: {
  job: Job; isTop: boolean; index: number; onApply: () => void; onPass: () => void
}) {
  const x = useMotionValue(0)
  const opacity = useTransform(x, [-200, 0, 200], [0, 1, 0])
  const rotate = useTransform(x, [-200, 200], [-10, 10])
  const passOpacity = useTransform(x, [-100, -20], [0.8, 0])
  const applyOpacity = useTransform(x, [20, 100], [0, 0.8])

  const handleDragEnd = (_e: unknown, info: { offset: { x: number } }) => {
    if (info.offset.x > 100) onApply()
    else if (info.offset.x < -100) onPass()
  }

  const scoreColor =
    (job.matchScore ?? 0) >= 90 ? "text-green-600 dark:text-green-400" :
    (job.matchScore ?? 0) >= 80 ? "text-primary" :
    "text-amber-600 dark:text-amber-400"

  return (
    <motion.div
      className="absolute inset-0 origin-bottom"
      style={{
        x: isTop ? x : 0,
        opacity: isTop ? opacity : 1 - (index * 0.2),
        rotate: isTop ? rotate : 0,
        scale: 1 - (index * 0.05),
        y: index * 16,
        zIndex: 10 - index,
      }}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      whileDrag={{ cursor: "grabbing" }}
      animate={{ scale: 1 - (index * 0.05), y: index * 16 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <Card className="flex h-full w-full flex-col overflow-hidden border-2 bg-card shadow-xl select-none">
        {/* Swipe overlays */}
        <motion.div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-destructive/10" style={{ opacity: passOpacity }}>
          <div className="rounded-full bg-destructive p-8 shadow-2xl"><X className="h-16 w-16 text-white" /></div>
        </motion.div>
        <motion.div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-primary/10" style={{ opacity: applyOpacity }}>
          <div className="rounded-full bg-primary p-8 shadow-2xl"><Check className="h-16 w-16 text-white" /></div>
        </motion.div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col no-scrollbar">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-2xl font-bold leading-tight tracking-tight">{job.title}</h3>
              <div className="flex items-center text-muted-foreground gap-2">
                <Building2 className="h-4 w-4" />
                <span className="font-medium text-foreground/80">{job.company}</span>
              </div>
            </div>
            {job.sourceName && (
              <Badge variant="outline" className="text-xs bg-muted/50 whitespace-nowrap">{job.sourceName}</Badge>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Badge variant="secondary" className="flex items-center gap-1.5 px-3 py-1 text-sm font-medium">
              <SourceIcon type={job.sourceType} />
              <span className="capitalize">{job.sourceType}</span>
            </Badge>
            {job.location && (
              <Badge variant="outline" className="flex items-center gap-1.5 px-3 py-1 text-sm font-medium text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />{job.location}
              </Badge>
            )}
            {job.salaryRange && (
              <Badge variant="outline" className="flex items-center gap-1.5 px-3 py-1 text-sm font-medium bg-green-500/5 border-green-500/20 text-green-700 dark:text-green-400">
                <DollarSign className="h-3.5 w-3.5" />{job.salaryRange}
              </Badge>
            )}
          </div>

          {job.matchScore != null && (
            <div className="mt-6 rounded-xl border bg-accent/30 p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Target className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className={`text-xl font-bold ${scoreColor}`}>{job.matchScore}%</span>
                    <span className="text-sm font-medium text-muted-foreground">Match</span>
                  </div>
                  {job.matchReason && (
                    <p className="mt-1 text-sm text-foreground/80 leading-snug">{job.matchReason}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {job.description && (
            <div className="mt-6">
              <h4 className="font-semibold mb-2">About the role</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed line-clamp-6">{job.description}</p>
            </div>
          )}
        </div>

        <div className="flex h-20 shrink-0 items-center justify-center gap-6 border-t bg-muted/30 px-6">
          <Button variant="outline" size="icon" className="h-14 w-14 rounded-full border-2 border-destructive/20 text-destructive hover:bg-destructive hover:text-white" onClick={onPass}>
            <X className="h-6 w-6" /><span className="sr-only">Pass</span>
          </Button>
          <Button variant="outline" size="icon" className="h-14 w-14 rounded-full border-2 border-primary/20 text-primary hover:bg-primary hover:text-white" onClick={onApply}>
            <Check className="h-6 w-6" /><span className="sr-only">Apply</span>
          </Button>
        </div>
      </Card>
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Scrape dialog
// ---------------------------------------------------------------------------
function ScrapeDialog({
  open, onOpenChange, onSuccess, defaultKeywords, defaultLocation
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSuccess: () => void
  defaultKeywords: string
  defaultLocation: string
}) {
  const triggerScrape = useTriggerScrape()
  const [keywords, setKeywords] = useState(defaultKeywords || "Full Stack Developer")
  const [location, setLocation] = useState(defaultLocation || "Remote")
  const [sources, setSources] = useState({
    linkedin: true,
    indeed: true,
    wellfound: true,
    rocketship: true,
    company: true,
  })

  // Sync defaults when preferences load
  useEffect(() => {
    if (defaultKeywords) setKeywords(defaultKeywords)
    if (defaultLocation) setLocation(defaultLocation)
  }, [defaultKeywords, defaultLocation])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const activeSources = Object.entries(sources)
      .filter(([, isActive]) => isActive)
      .map(([key]) => key) as string[]

    triggerScrape.mutate({ data: { keywords, location, sources: activeSources as any } }, {
      onSuccess: () => onSuccess()
    })
  }

  const sourceList = [
    { key: "linkedin",   label: "LinkedIn",          desc: "Professional network" },
    { key: "indeed",     label: "Indeed",             desc: "RSS-powered search" },
    { key: "wellfound",  label: "Wellfound",          desc: "Startup roles" },
    { key: "rocketship", label: "Remote Rocketship",  desc: "Remote-first tech jobs" },
    { key: "company",    label: "Company Pages",      desc: "Custom career pages" },
  ] as const

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Filter className="h-5 w-5" />Configure Search</DialogTitle>
            <DialogDescription>Keywords are pre-filled from your saved preferences.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-6">
            <div className="grid gap-2">
              <Label htmlFor="keywords">Job Title / Keywords</Label>
              <Input id="keywords" placeholder="e.g. Full Stack Engineer, React" value={keywords} onChange={e => setKeywords(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="location">Location</Label>
              <Input id="location" placeholder="e.g. Remote, Bangalore, US" value={location} onChange={e => setLocation(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Sources</Label>
              <div className="grid grid-cols-1 gap-2">
                {sourceList.map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50 transition-colors">
                    <Switch
                      checked={sources[key as keyof typeof sources]}
                      onCheckedChange={v => setSources(s => ({ ...s, [key]: v }))}
                    />
                    <span className="text-sm font-medium">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={triggerScrape.isPending}>
              {triggerScrape.isPending ? "Scraping…" : "Start Scrape"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
