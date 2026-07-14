import { DateTime, Duration, Effect, Random, Schema } from "effect"
import { createEffectQuery } from "effect-query"
import * as FetchHttpClient from "effect/unstable/http/FetchHttpClient"
import * as HttpClient from "effect/unstable/http/HttpClient"
import * as HttpClientResponse from "effect/unstable/http/HttpClientResponse"

import { PokemonDataError, PokemonRequestError } from "./pokemon-error"

export { PokemonDataError, PokemonRequestError } from "./pokemon-error"
export type { PokemonFailure, PokemonQueryError } from "./pokemon-error"

const NamedResourceSchema = Schema.Struct({
  name: Schema.String,
})

const PokemonResponseSchema = Schema.Struct({
  abilities: Schema.Array(
    Schema.Struct({
      ability: NamedResourceSchema,
      is_hidden: Schema.Boolean,
    }),
  ),
  base_experience: Schema.Finite,
  height: Schema.Finite,
  id: Schema.Finite,
  name: Schema.String,
  sprites: Schema.Struct({
    front_default: Schema.NullOr(Schema.String),
  }),
  types: Schema.Array(
    Schema.Struct({
      slot: Schema.Finite,
      type: NamedResourceSchema,
    }),
  ),
  weight: Schema.Finite,
})

const PokemonListResponseSchema = Schema.Struct({
  results: Schema.Array(NamedResourceSchema).check(Schema.isLengthBetween(16, 16)),
})

const StageSchema = Schema.Struct({
  detail: Schema.String,
  id: Schema.String,
  label: Schema.String,
  state: Schema.Literals(["complete", "active", "pending"]),
})

const MetricSchema = Schema.Struct({
  label: Schema.String,
  value: Schema.String,
})

export const PokemonSnapshotSchema = Schema.Struct({
  fetchedAt: Schema.Date,
  id: Schema.Finite,
  metrics: Schema.Array(MetricSchema),
  name: Schema.String,
  requestId: Schema.String,
  spriteUrl: Schema.NullOr(Schema.String),
  stages: Schema.Array(StageSchema),
  status: Schema.Literal("live"),
  summary: Schema.String,
})

export type PokemonSnapshot = typeof PokemonSnapshotSchema.Type

export interface PokemonListItem {
  readonly index: number
  readonly name: string
}

const decodePokemon = HttpClientResponse.schemaBodyJson(PokemonResponseSchema)
const decodePokemonList = HttpClientResponse.schemaBodyJson(PokemonListResponseSchema)
const tileIndices = Array.from({ length: 16 }, (_, index) => index)

const requestStages: PokemonSnapshot["stages"] = [
  {
    detail: "TanStack Start begins the PokéAPI request before rendering.",
    id: "route",
    label: "Route loader",
    state: "complete",
  },
  {
    detail: "Effect HttpClient performs a cancellable GET request.",
    id: "effect",
    label: "Effect program",
    state: "complete",
  },
  {
    detail: "Effect Schema decodes the external JSON response.",
    id: "schema",
    label: "Schema boundary",
    state: "complete",
  },
  {
    detail: "Query dehydrates the result for browser hydration.",
    id: "hydrate",
    label: "Query cache",
    state: "complete",
  },
]

function toPokemonSnapshot(
  response: typeof PokemonResponseSchema.Type,
  fetchedAt: Date,
): PokemonSnapshot {
  const types = response.types.map(({ type }) => type.name)
  const abilities = response.abilities.map(({ ability }) => ability.name)

  return {
    fetchedAt,
    id: response.id,
    metrics: [
      { label: "Pokédex ID", value: `#${response.id}` },
      { label: "Type", value: types.join(" / ") },
      { label: "Base experience", value: String(response.base_experience) },
    ],
    name: response.name.charAt(0).toUpperCase() + response.name.slice(1),
    requestId: `pokeapi:${response.id}`,
    spriteUrl: response.sprites.front_default,
    stages: requestStages,
    status: "live",
    summary: `${types.join(" / ")} type with ${abilities.join(", ")} abilities.`,
  }
}

export const getPokemon = (pokemon: string) =>
  HttpClient.get(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(pokemon)}`).pipe(
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.mapError((error) =>
      PokemonRequestError.make({
        message: error.message,
        pokemon,
      }),
    ),
    Effect.flatMap((response) =>
      response.pipe(
        decodePokemon,
        Effect.mapError((error) =>
          PokemonDataError.make({
            message: error.message,
            pokemon,
          }),
        ),
      ),
    ),
    Effect.flatMap((response) =>
      DateTime.nowAsDate.pipe(Effect.map((fetchedAt) => toPokemonSnapshot(response, fetchedAt))),
    ),
  )

const getPokemonWithLatency = (pokemon: string) =>
  Random.nextIntBetween(1_000, 3_000).pipe(
    Effect.flatMap((latency) => getPokemon(pokemon).pipe(Effect.delay(Duration.millis(latency)))),
  )

export const getPokemonList = HttpClient.get(
  "https://pokeapi.co/api/v2/pokemon?limit=16&offset=0",
).pipe(
  Effect.flatMap(HttpClientResponse.filterStatusOk),
  Effect.mapError((error) =>
    PokemonRequestError.make({
      message: error.message,
      pokemon: "list",
    }),
  ),
  Effect.flatMap((response) =>
    response.pipe(
      decodePokemonList,
      Effect.mapError((error) =>
        PokemonDataError.make({
          message: error.message,
          pokemon: "list",
        }),
      ),
    ),
  ),
  Effect.map(
    (response): ReadonlyArray<PokemonListItem> =>
      response.results.map(({ name }, index) => ({ index, name })),
  ),
)

export const selectPokemonIndices = (excludedIndices: ReadonlyArray<number>) =>
  Effect.sync(() => new Set(excludedIndices)).pipe(
    Effect.flatMap((excludedIndexSet) =>
      Random.shuffle(tileIndices.filter((index) => !excludedIndexSet.has(index))),
    ),
    Effect.map((indices) => indices.slice(0, 4)),
  )

const effectQuery = FetchHttpClient.layer.pipe(createEffectQuery)

const pokemonKeys = {
  all: ["pokemon"] as const,
  detail: (pokemon: string) => [...pokemonKeys.all, "detail", pokemon] as const,
  list: () => [...pokemonKeys.all, "list", 16] as const,
  selection: (phase: "server" | "client", excludedIndices: ReadonlyArray<number>) =>
    [...pokemonKeys.all, "selection", phase, ...excludedIndices] as const,
}

export const pokemonQueries = {
  detail: (pokemon: string) =>
    effectQuery.queryOptions({
      queryKey: pokemonKeys.detail(pokemon),
      queryFn: () => getPokemonWithLatency(pokemon),
      staleTime: Number.POSITIVE_INFINITY,
    }),
  list: effectQuery.queryOptions({
    queryKey: pokemonKeys.list(),
    queryFn: () => getPokemonList,
    staleTime: Number.POSITIVE_INFINITY,
  }),
  selection: (phase: "server" | "client", excludedIndices: ReadonlyArray<number>) =>
    effectQuery.queryOptions({
      queryKey: pokemonKeys.selection(phase, excludedIndices),
      queryFn: () => selectPokemonIndices(excludedIndices),
      staleTime: Number.POSITIVE_INFINITY,
    }),
}
