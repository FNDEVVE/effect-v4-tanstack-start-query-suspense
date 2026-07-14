import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { Suspense } from "react"

import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "~/components/ui/item"
import { Skeleton } from "~/components/ui/skeleton"
import { pokemonQueries } from "~/lib/pokemon"

export const Route = createFileRoute("/pokemon/$pokemon")({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(pokemonQueries.detail(params.pokemon))
  },
  component: PokemonPage,
})

function PokemonPage() {
  const { pokemon } = Route.useParams()

  return (
    <main className="min-h-dvh px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <Button nativeButton={false} render={<Link to="/" />} size="sm" variant="outline">
          Back to all Pokémon
        </Button>
        <Suspense fallback={<PokemonDetailSkeleton name={capitalize(pokemon)} />}>
          <PokemonDetail pokemon={pokemon} />
        </Suspense>
      </div>
    </main>
  )
}

function PokemonDetail({ pokemon }: { readonly pokemon: string }) {
  const { data } = useSuspenseQuery(pokemonQueries.detail(pokemon))

  return (
    <Item className="items-start" size="default" variant="outline">
      <ItemMedia className="w-full self-center rounded-2xl bg-muted sm:w-56">
        {data.spriteUrl === null ? (
          <span className="grid aspect-square w-full place-items-center text-muted-foreground">
            No sprite
          </span>
        ) : (
          <img
            alt={data.name}
            className="aspect-square w-full object-contain image-rendering-pixelated"
            height={224}
            src={data.spriteUrl}
            width={224}
          />
        )}
      </ItemMedia>
      <ItemContent className="min-w-0 gap-4">
        <div className="flex flex-col gap-2">
          <Badge>{data.status}</Badge>
          <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
            {data.name}
          </h1>
          <ItemDescription className="max-w-2xl text-base leading-7">
            {data.summary}
          </ItemDescription>
        </div>
        <ItemGroup className="grid sm:grid-cols-3">
          {data.metrics.map((metric) => (
            <Item key={metric.label} size="xs" variant="muted">
              <ItemContent>
                <ItemDescription>{metric.label}</ItemDescription>
                <ItemTitle>{metric.value}</ItemTitle>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
        <ItemDescription>
          Query {data.requestId} completed at {data.fetchedAt.toISOString()}.
        </ItemDescription>
      </ItemContent>
    </Item>
  )
}

function PokemonDetailSkeleton({ name }: { readonly name: string }) {
  return (
    <Item className="items-start" size="default" variant="outline">
      <ItemMedia className="w-full self-center sm:w-56">
        <Skeleton className="aspect-square w-full" />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-4">
        <div className="flex flex-col gap-3">
          <Badge variant="secondary">Loading detail</Badge>
          <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">{name}</h1>
          <Skeleton className="h-5 w-full max-w-md" />
        </div>
        <ItemGroup className="grid sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton className="h-16" key={index} />
          ))}
        </ItemGroup>
      </ItemContent>
    </Item>
  )
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
