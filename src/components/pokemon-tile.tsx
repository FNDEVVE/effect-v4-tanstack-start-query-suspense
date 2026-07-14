import type { UseQueryResult } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"

import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar"
import { Badge } from "~/components/ui/badge"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "~/components/ui/item"
import type { PokemonListItem, PokemonQueryError, PokemonSnapshot } from "~/lib/pokemon"

export type FetchOwner = "server selected" | "client auto" | "on intent"

interface PokemonTileProps {
  readonly item: PokemonListItem
  readonly owner: FetchOwner
  readonly query: UseQueryResult<PokemonSnapshot, PokemonQueryError>
}

const ownerVariant = {
  "server selected": "default",
  "client auto": "secondary",
  "on intent": "secondary",
} as const

export function PokemonTile({ item, owner, query }: PokemonTileProps) {
  const pokemon = query.data
  const displayName = pokemon?.name ?? capitalize(item.name)

  return (
    <Item
      className="min-h-20 flex-nowrap"
      render={<Link params={{ pokemon: item.name }} preload="intent" to="/pokemon/$pokemon" />}
      size="xs"
      variant="outline"
    >
      <ItemMedia className="self-center translate-y-0">
        <Avatar>
          {pokemon?.spriteUrl === undefined || pokemon.spriteUrl === null ? null : (
            <AvatarImage alt={displayName} src={pokemon.spriteUrl} />
          )}
          <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="w-full justify-between">
          <span className="truncate">{displayName}</span>
          <Badge variant={ownerVariant[owner]}>{owner}</Badge>
        </ItemTitle>
        <ItemDescription className="text-xs" aria-live="polite">
          Query {query.status}; network {query.fetchStatus}
        </ItemDescription>
        {query.error === null ? null : (
          <ItemDescription>{formatQueryError(query.error)}</ItemDescription>
        )}
      </ItemContent>
    </Item>
  )
}

function formatQueryError(error: PokemonQueryError) {
  return error.match({
    PokemonDataError: (failure) => failure.message,
    PokemonRequestError: (failure) => failure.message,
    OrElse: () => "Unexpected Effect defect",
  })
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
