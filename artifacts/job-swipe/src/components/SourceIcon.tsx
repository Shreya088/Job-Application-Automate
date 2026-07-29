import { SiIndeed, SiWellfound } from "react-icons/si"
import { Linkedin, Briefcase, Rocket } from "lucide-react"
import type { Job } from "@workspace/api-client-react"

type SourceType = Job["sourceType"]

export function SourceIcon({ type, className = "h-4 w-4" }: { type: SourceType; className?: string }) {
  switch (type) {
    case "linkedin":
      return <Linkedin className={className} style={{ color: "#0077b5" }} />
    case "indeed":
      return <SiIndeed className={className} style={{ color: "#003A9B" }} />
    case "wellfound":
      return <SiWellfound className={className} style={{ color: "#000000" }} />
    case "rocketship":
      return <Rocket className={className} style={{ color: "#e85d04" }} />
    case "naukri":
    case "company":
    case "other":
    default:
      return <Briefcase className={className} />
  }
}
