import * as React from "react"
import { Link, useLocation } from "wouter"
import { Briefcase, Layers, Inbox, Settings, LayoutDashboard, Database } from "lucide-react"

import { cn } from "@/lib/utils"

const navItems = [
  { icon: Layers, label: "Swipe", href: "/swipe" },
  { icon: Briefcase, label: "Applied", href: "/applied" },
  { icon: Inbox, label: "Passed", href: "/passed" },
  { icon: LayoutDashboard, label: "Stats", href: "/stats" },
  { icon: Database, label: "Sources", href: "/sources" },
  { icon: Settings, label: "Settings", href: "/settings" },
]

export function Sidebar() {
  const [location] = useLocation()

  return (
    <aside className="fixed inset-y-0 left-0 z-20 flex w-16 flex-col items-center border-r bg-background py-6 md:w-64 md:items-stretch md:px-4">
      <div className="flex h-12 w-full items-center justify-center md:justify-start md:px-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Briefcase className="h-5 w-5" />
          </div>
          <span className="hidden text-lg font-bold tracking-tight md:block">JobSwipe</span>
        </div>
      </div>
      
      <nav className="flex w-full flex-col gap-2">
        {navItems.map((item) => {
          const isActive = location === item.href
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-lg md:h-10 md:w-full md:justify-start md:px-4 md:py-2 transition-all duration-200 group",
                isActive 
                  ? "bg-primary/10 text-primary font-semibold" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon className={cn("h-5 w-5 md:mr-3", isActive ? "text-primary" : "")} />
              <span className="hidden md:block">{item.label}</span>
              {/* Tooltip for mobile */}
              <span className="absolute left-16 rounded-md bg-popover px-2 py-1 text-xs font-medium text-popover-foreground opacity-0 shadow-md group-hover:opacity-100 md:hidden z-50 transition-opacity">
                {item.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
