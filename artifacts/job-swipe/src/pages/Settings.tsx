import { useState, useEffect } from "react"
import { useTriggerScrape, useGetResume, useGetPreferences, useUpdatePreferences } from "@workspace/api-client-react"
import { Shell } from "@/components/layout/Shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Settings2, RefreshCw, FileText, Bot, Save, MapPin, Briefcase, Building2, Users, BarChart3 } from "lucide-react"

export default function Settings() {
  const triggerScrape = useTriggerScrape()
  const { data: resume } = useGetResume()
  const { data: prefs, isLoading: prefsLoading } = useGetPreferences()
  const updatePrefs = useUpdatePreferences()

  // --- Search params (for manual scrape trigger) ---
  const [scrapeKeywords, setScrapeKeywords] = useState("")
  const [scrapeLocation, setScrapeLocation] = useState("")
  const [sources, setSources] = useState({
    linkedin: true,
    indeed: true,
    wellfound: true,
    rocketship: true,
    company: true,
  })

  // --- User preferences ---
  const [jobTitle, setJobTitle] = useState("")
  const [location, setLocation] = useState("")
  const [openToRemote, setOpenToRemote] = useState(true)
  const [companyType, setCompanyType] = useState("any")
  const [companySize, setCompanySize] = useState("any")
  const [experienceLevel, setExperienceLevel] = useState("any")
  const [additionalKeywords, setAdditionalKeywords] = useState("")
  const [prefsSaved, setPrefsSaved] = useState(false)

  // Populate form from loaded prefs
  useEffect(() => {
    if (!prefs) return
    setJobTitle(prefs.jobTitle ?? "")
    setLocation(prefs.location ?? "")
    setOpenToRemote(prefs.openToRemote ?? true)
    setCompanyType(prefs.companyType ?? "any")
    setCompanySize(prefs.companySize ?? "any")
    setExperienceLevel(prefs.experienceLevel ?? "any")
    setAdditionalKeywords(prefs.additionalKeywords ?? "")
    // Pre-fill scrape defaults from prefs
    setScrapeKeywords(prefs.jobTitle ?? "")
    setScrapeLocation(prefs.location ?? "")
  }, [prefs])

  const handleSavePrefs = () => {
    updatePrefs.mutate({
      data: {
        jobTitle,
        location,
        openToRemote,
        companyType: companyType as any,
        companySize: companySize as any,
        experienceLevel: experienceLevel as any,
        additionalKeywords,
      }
    }, {
      onSuccess: () => {
        setPrefsSaved(true)
        setScrapeKeywords(jobTitle)
        setScrapeLocation(location)
        setTimeout(() => setPrefsSaved(false), 2500)
      }
    })
  }

  const handleScrape = () => {
    const activeSources = Object.entries(sources)
      .filter(([, isActive]) => isActive)
      .map(([key]) => key) as string[]

    triggerScrape.mutate({
      data: {
        keywords: scrapeKeywords || jobTitle,
        location: scrapeLocation || location,
        sources: activeSources as any,
      }
    })
  }

  const sourceList = [
    { key: "linkedin",   label: "LinkedIn",         desc: "Professional network jobs" },
    { key: "indeed",     label: "Indeed",            desc: "Broad RSS-based search" },
    { key: "wellfound",  label: "Wellfound",         desc: "Startup & startup-adjacent" },
    { key: "rocketship", label: "Remote Rocketship", desc: "Curated remote tech roles" },
    { key: "company",    label: "Company Pages",     desc: "Custom career pages you added" },
  ] as const

  return (
    <Shell>
      <div className="p-6 max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Settings2 className="h-8 w-8 text-primary" />
            Settings
          </h1>
          <p className="text-muted-foreground mt-1">Personalize your job hunt. Preferences pre-fill the scraper and guide matching.</p>
        </div>

        {/* ── Preferences ───────────────────────────────────── */}
        <Card>
          <CardHeader>
            <CardTitle>Your Preferences</CardTitle>
            <CardDescription>
              These are saved and used to pre-fill every scrape. The matcher reads your job title to find related roles.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {prefsLoading ? (
              <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">Loading…</div>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5 text-muted-foreground" />Target Job Title</Label>
                    <Input
                      placeholder="e.g. Full Stack Developer"
                      value={jobTitle}
                      onChange={e => setJobTitle(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Used to expand search to related titles (e.g. Backend Dev, Frontend Dev)</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-muted-foreground" />Preferred Location</Label>
                    <Input
                      placeholder="e.g. Remote, Bangalore, Mumbai"
                      value={location}
                      onChange={e => setLocation(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <p className="font-medium text-sm">Open to Remote</p>
                    <p className="text-xs text-muted-foreground">Show remote-first roles in your feed</p>
                  </div>
                  <Switch checked={openToRemote} onCheckedChange={setOpenToRemote} />
                </div>

                <div className="grid gap-5 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 text-muted-foreground" />Company Type</Label>
                    <Select value={companyType} onValueChange={setCompanyType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any</SelectItem>
                        <SelectItem value="startup">Startup</SelectItem>
                        <SelectItem value="scaleup">Scaleup</SelectItem>
                        <SelectItem value="enterprise">Enterprise</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-muted-foreground" />Company Size</Label>
                    <Select value={companySize} onValueChange={setCompanySize}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any</SelectItem>
                        <SelectItem value="small">Small (&lt;50)</SelectItem>
                        <SelectItem value="medium">Medium (50–500)</SelectItem>
                        <SelectItem value="large">Large (500+)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />Experience Level</Label>
                    <Select value={experienceLevel} onValueChange={setExperienceLevel}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any</SelectItem>
                        <SelectItem value="junior">Junior (0–2 yrs)</SelectItem>
                        <SelectItem value="mid">Mid (2–5 yrs)</SelectItem>
                        <SelectItem value="senior">Senior (5+ yrs)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Extra Keywords</Label>
                  <Input
                    placeholder="e.g. React, Node.js, PostgreSQL, TypeScript"
                    value={additionalKeywords}
                    onChange={e => setAdditionalKeywords(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Appended to every scrape query alongside your job title</p>
                </div>
              </>
            )}
          </CardContent>
          <CardFooter className="border-t bg-muted/10 pt-5 flex items-center gap-3">
            <Button onClick={handleSavePrefs} disabled={updatePrefs.isPending || prefsLoading}>
              {updatePrefs.isPending ? (
                <><RefreshCw className="mr-2 h-4 w-4 animate-spin" />Saving…</>
              ) : (
                <><Save className="mr-2 h-4 w-4" />Save Preferences</>
              )}
            </Button>
            {prefsSaved && <span className="text-sm text-green-600 dark:text-green-400 font-medium">Saved ✓</span>}
            {updatePrefs.isError && <span className="text-sm text-destructive">Failed to save</span>}
          </CardFooter>
        </Card>

        <Separator />

        {/* ── Manual Scrape ─────────────────────────────────── */}
        <div className="grid gap-8 md:grid-cols-2">
          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Scrape Parameters</CardTitle>
                <CardDescription>Override keywords/location for this one run.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Keywords</Label>
                  <Input
                    placeholder={jobTitle || "e.g. Full Stack Engineer, React"}
                    value={scrapeKeywords}
                    onChange={e => setScrapeKeywords(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input
                    placeholder={location || "e.g. Remote, Bangalore"}
                    value={scrapeLocation}
                    onChange={e => setScrapeLocation(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data Sources</CardTitle>
                <CardDescription>Select which platforms to sweep.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {sourceList.map(({ key, label, desc }) => (
                  <div key={key} className="flex items-center justify-between rounded-lg border p-3.5">
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                    </div>
                    <Switch
                      checked={sources[key as keyof typeof sources]}
                      onCheckedChange={v => setSources(s => ({ ...s, [key]: v }))}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-8">
            <Card className="bg-primary/5 border-primary/20 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Bot className="h-5 w-5" />
                  Manual Run
                </CardTitle>
                <CardDescription>
                  Only jobs with ≥70% resume match in IT/Engineering are saved.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {triggerScrape.isSuccess && (
                  <div className="mb-4 rounded-md bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400 border border-green-500/20">
                    Scrape queued — refresh the swipe deck in ~30 seconds.
                  </div>
                )}
                {triggerScrape.isError && (
                  <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20">
                    Failed to start scraper. Check that a resume is uploaded.
                  </div>
                )}
                <Button
                  size="lg"
                  className="w-full h-14 text-lg font-semibold shadow-xl"
                  onClick={handleScrape}
                  disabled={triggerScrape.isPending}
                >
                  {triggerScrape.isPending ? (
                    <><RefreshCw className="mr-2 h-5 w-5 animate-spin" />Scraping…</>
                  ) : "Sweep Now"}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resume Profile</CardTitle>
                <CardDescription>The active resume used to score jobs.</CardDescription>
              </CardHeader>
              <CardContent>
                {resume ? (
                  <div className="flex items-start gap-4 rounded-xl border bg-muted/30 p-4">
                    <FileText className="h-8 w-8 text-primary mt-1" />
                    <div>
                      <p className="font-medium">{resume.fileName || "Resume.txt"}</p>
                      <p className="text-sm text-muted-foreground mb-3">
                        Last updated {new Date(resume.updatedAt).toLocaleDateString()}
                      </p>
                      <Badge variant="secondary">Active</Badge>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground border border-dashed rounded-xl">
                    No resume loaded. Jobs will not be scored.
                  </div>
                )}
              </CardContent>
              <CardFooter className="border-t bg-muted/10 pt-5">
                <Button variant="outline" className="w-full" asChild>
                  <a href="/">Update Resume</a>
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </Shell>
  )
}
