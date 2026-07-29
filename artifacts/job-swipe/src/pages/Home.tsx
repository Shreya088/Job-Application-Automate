import { useLocation } from "wouter"
import { Shell } from "@/components/layout/Shell"
import { useGetResume } from "@workspace/api-client-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useUploadResume } from "@workspace/api-client-react"
import { useState, useRef, useCallback } from "react"
import { Upload, FileText, ArrowRight, CheckCircle2 } from "lucide-react"

export default function Home() {
  const [, setLocation] = useLocation()
  const { data: resume, isLoading, refetch } = useGetResume()
  const uploadResume = useUploadResume()
  
  const [text, setText] = useState("")
  const [mode, setMode] = useState<"view" | "upload">("view")

  const handleSave = () => {
    if (!text.trim()) return
    uploadResume.mutate({ data: { rawText: text, fileName: "pasted-resume.txt" } }, {
      onSuccess: () => {
        refetch()
        setMode("view")
        setLocation("/swipe")
      }
    })
  }

  // Still on first fetch — show spinner briefly
  if (isLoading && !resume) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (resume && mode === "view") {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-6 py-12 text-center">
        <div className="mx-auto flex w-full max-w-md flex-col items-center space-y-8">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Resume Ready</h1>
            <p className="text-muted-foreground">
              Your profile is loaded and jobs are being scored against it.
            </p>
          </div>

          <div className="w-full space-y-4 rounded-xl border bg-card p-6 shadow-sm text-left">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-muted-foreground" />
              <div className="flex-1 truncate">
                <p className="truncate font-medium">{resume.fileName || "Resume"}</p>
                <p className="text-xs text-muted-foreground">
                  Updated {new Date(resume.updatedAt).toLocaleDateString()}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setMode("upload")}>
                Update
              </Button>
            </div>
            
            {resume.parsedSkills && (
              <div className="pt-4 border-t">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Detected Skills</p>
                <p className="text-sm line-clamp-2">{resume.parsedSkills}</p>
              </div>
            )}
          </div>

          <Button size="lg" className="w-full text-lg h-14" onClick={() => setLocation("/swipe")}>
            Start Swiping <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-6 py-12">
      <div className="mx-auto w-full max-w-xl space-y-8">
        <div className="space-y-2 text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Upload className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Set up your profile</h1>
          <p className="text-muted-foreground">
            Paste your resume text below. We'll use this to score every job we find against your experience.
          </p>
        </div>

        <div className="space-y-4">
          <Textarea 
            placeholder="Paste your resume text here..." 
            className="min-h-[300px] resize-none font-mono text-sm leading-relaxed"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button 
            size="lg" 
            className="w-full" 
            disabled={!text.trim() || uploadResume.isPending}
            onClick={handleSave}
          >
            {uploadResume.isPending ? "Saving..." : "Save Resume"}
          </Button>
          
          {resume && (
             <Button variant="ghost" className="w-full" onClick={() => setMode("view")}>
               Cancel
             </Button>
          )}
        </div>
      </div>
    </div>
  )
}
