import { useQueries, useQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"

import { Item, ItemContent, ItemDescription, ItemTitle } from "~/components/ui/item"
import { pokemonQueries, type PokemonListItem } from "~/lib/pokemon"

import { PokemonTile, type FetchOwner } from "./pokemon-tile"

interface PokemonListProps {
  readonly pokemonList: ReadonlyArray<PokemonListItem>
  readonly serverIndices: ReadonlyArray<number>
}

const emptyIndices: ReadonlyArray<number> = []

export function PokemonList({ pokemonList, serverIndices }: PokemonListProps) {
  const hydrated = useHydrated()
  const clientSelection = useQuery({
    ...pokemonQueries.selection("client", serverIndices),
    enabled: hydrated,
  })
  const clientIndices = clientSelection.data ?? emptyIndices
  const serverIndexSet = new Set(serverIndices)
  const clientIndexSet = new Set(clientIndices)
  const activeIndices = new Set([...serverIndices, ...clientIndices])
  const detailQueries = useQueries({
    queries: pokemonList.map(({ index, name }) => ({
      ...pokemonQueries.detail(name),
      enabled: activeIndices.has(index),
    })),
  })

  return (
    <section className="flex flex-col gap-4" aria-labelledby="pokemon-grid-title">
      <Item
        className="flex-col items-stretch sm:flex-row sm:items-center"
        size="sm"
        variant="outline"
      >
        <ItemContent>
          <ItemTitle>
            <h2 id="pokemon-grid-title">Query lifecycle grid</h2>
          </ItemTitle>
          <ItemDescription>All sixteen Pokémon stay visible in one static grid.</ItemDescription>
        </ItemContent>
        <ItemContent className="flex-none">
          <ItemTitle>Server selection</ItemTitle>
          <ItemDescription>{serverIndices.join(", ")}</ItemDescription>
        </ItemContent>
        <ItemContent className="flex-none">
          <ItemTitle>Client selection</ItemTitle>
          <ItemDescription>{clientSelection.fetchStatus}</ItemDescription>
        </ItemContent>
      </Item>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {pokemonList.map((item) => {
          const query = detailQueries[item.index]
          if (query === undefined) return null

          return (
            <PokemonTile
              item={item}
              key={item.index}
              owner={getFetchOwner(item.index, serverIndexSet, clientIndexSet)}
              query={query}
            />
          )
        })}
      </div>
    </section>
  )
}

function getFetchOwner(
  index: number,
  serverIndices: ReadonlySet<number>,
  clientIndices: ReadonlySet<number>,
): FetchOwner {
  if (serverIndices.has(index)) return "server selected"
  if (clientIndices.has(index)) return "client auto"
  return "on intent"
}
