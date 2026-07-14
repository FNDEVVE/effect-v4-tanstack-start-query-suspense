import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { PokemonGrid } from "~/components/pokemon-grid"
import { Card, CardContent, CardHeader } from "~/components/ui/card"
import { Skeleton } from "~/components/ui/skeleton"
import { pokemonQueries } from "~/lib/pokemon"

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [, serverIndices] = await Promise.all([
      context.queryClient.ensureQueryData(pokemonQueries.list),
      context.queryClient.ensureQueryData(pokemonQueries.selection("server", [])),
    ])

    return {
      serverIndices,
    } as const
  },
  component: ShowcasePage,
  pendingComponent: PendingPage,
})

function ShowcasePage() {
  const loaderData = Route.useLoaderData()
  const { data: pokemonList } = useSuspenseQuery(pokemonQueries.list)

  return <PokemonGrid pokemonList={pokemonList} serverIndices={loaderData.serverIndices} />
}

function PendingPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-muted/30 p-6" aria-busy="true">
      <Card className="w-full max-w-xl rounded-3xl">
        <CardHeader className="space-y-3">
          <p className="text-xs font-medium tracking-widest text-primary uppercase">Pokédex</p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Loading the list…</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Detail requests no longer block the first page.
          </p>
        </CardHeader>
        <CardContent className="grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton className="aspect-square rounded-2xl" key={index} />
          ))}
        </CardContent>
      </Card>
    </main>
  )
}
