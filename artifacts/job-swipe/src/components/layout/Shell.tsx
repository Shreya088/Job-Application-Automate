import * as React from "react"
import { Sidebar } from "./Sidebar"

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] w-full bg-muted/20">
      <Sidebar />
      <main className="flex-1 ml-16 md:ml-64">
        {children}
      </main>
    </div>
  )
}
