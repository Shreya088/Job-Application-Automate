export default function NotFound() {
  return (
    <div className="flex h-[100dvh] w-full flex-col items-center justify-center space-y-4 bg-background px-4 text-center">
      <div className="space-y-2">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl text-foreground">404</h1>
        <p className="text-lg text-muted-foreground">The page you're looking for doesn't exist.</p>
      </div>
      <a href="/" className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90">
        Return Home
      </a>
    </div>
  )
}
