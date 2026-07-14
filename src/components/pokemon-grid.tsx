import { Badge } from "~/components/ui/badge"
import type { PokemonListItem } from "~/lib/pokemon"

import { PokemonList } from "./pokemon-list"

interface PokemonGridProps {
  readonly pokemonList: ReadonlyArray<PokemonListItem>
  readonly serverIndices: ReadonlyArray<number>
}

export function PokemonGrid({ pokemonList, serverIndices }: PokemonGridProps) {
  return (
    <main className="min-h-dvh">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
        <header className="flex max-w-4xl flex-col gap-4">
          <Badge variant="outline">Effect × TanStack Query</Badge>
          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-4xl leading-none font-semibold tracking-tight sm:text-6xl">
              Sixteen Pokémon, three query phases
            </h1>
            <p className="max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
              Four details start from the server selection, four begin after hydration, and the
              remaining eight load on navigation intent. Hover a Pokémon to warm its detail page.
            </p>
          </div>
        </header>

        <PokemonList pokemonList={pokemonList} serverIndices={serverIndices} />
      </div>
    </main>
  )
}
