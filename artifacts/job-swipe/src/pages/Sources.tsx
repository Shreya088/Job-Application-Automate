import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { 
  useListSources, 
  getListSourcesQueryKey, 
  useCreateSource, 
  useDeleteSource 
} from "@workspace/api-client-react"
import { Shell } from "@/components/layout/Shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Globe, Plus, Trash2, Building } from "lucide-react"

export default function Sources() {
  const queryClient = useQueryClient()
  const { data: sources, isLoading } = useListSources({ query: { queryKey: getListSourcesQueryKey() } })
  const createSource = useCreateSource()
  const deleteSource = useDeleteSource()

  const [name, setName] = useState("")
  const [url, setUrl] = useState("")

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !url) return

    createSource.mutate({ data: { name, url } }, {
      onSuccess: () => {
        setName("")
        setUrl("")
        queryClient.invalidateQueries({ queryKey: getListSourcesQueryKey() })
      }
    })
  }

  const handleDelete = (id: number) => {
    deleteSource.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSourcesQueryKey() })
      }
    })
  }

  return (
    <Shell>
      <div className="p-8 max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Custom Sources</h1>
          <p className="text-muted-foreground mt-1">
            Add specific company career pages or custom job boards to monitor.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_400px]">
          <Card className="order-2 md:order-1">
            <CardHeader>
              <CardTitle>Monitored Sites</CardTitle>
              <CardDescription>Your active list of custom scrape targets.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <div key={i} className="h-12 bg-muted rounded-md animate-pulse" />)}
                </div>
              ) : sources && sources.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Company / Name</TableHead>
                      <TableHead>URL</TableHead>
                      <TableHead className="w-[100px] text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sources.map(source => (
                      <TableRow key={source.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <Building className="h-4 w-4 text-muted-foreground" />
                            {source.name}
                          </div>
                        </TableCell>
                        <TableCell>
                          <a href={source.url} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1.5 truncate max-w-[200px]">
                            <Globe className="h-3 w-3" />
                            {source.url.replace(/^https?:\/\//, '')}
                          </a>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDelete(source.id)}
                            disabled={deleteSource.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
                  No custom sources added yet.
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="order-1 md:order-2 self-start sticky top-8">
            <CardHeader>
              <CardTitle>Add Source</CardTitle>
              <CardDescription>We will check this URL during every scrape run.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAdd} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Company Name</Label>
                  <Input 
                    id="name" 
                    placeholder="e.g. Stripe Careers" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="url">URL</Label>
                  <Input 
                    id="url" 
                    type="url"
                    placeholder="https://..." 
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full gap-2" disabled={!name || !url || createSource.isPending}>
                  <Plus className="h-4 w-4" /> Add Source
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </Shell>
  )
}
