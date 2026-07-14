import { it, layer } from "@effect/vitest"
import { QueryClient } from "@tanstack/react-query"
import { Effect, Layer, Random } from "effect"
import * as FetchHttpClient from "effect/unstable/http/FetchHttpClient"
import { describe, expect } from "vitest"

import { getPokemon, getPokemonList, pokemonQueries, selectPokemonIndices } from "./pokemon"

const pikachuPayload = {
  abilities: [
    { ability: { name: "static" }, is_hidden: false },
    { ability: { name: "lightning-rod" }, is_hidden: true },
  ],
  base_experience: 112,
  height: 4,
  id: 25,
  name: "pikachu",
  sprites: { front_default: "https://example.com/pikachu.png" },
  types: [{ slot: 1, type: { name: "electric" } }],
  weight: 60,
} as const

const pokemonListPayload = {
  results: Array.from({ length: 16 }, (_, index) => ({
    name: `pokemon-${index + 1}`,
  })),
}

describe("Pokémon selection", () => {
  it.effect("selects four distinct tile indices", () =>
    Effect.gen(function* () {
      // Given
      const selection = selectPokemonIndices([]).pipe(Random.withSeed("server-selection"))

      // When
      const indices = yield* selection

      // Then
      expect(indices).toHaveLength(4)
      expect(new Set(indices).size).toBe(4)
      expect(indices.every((index) => index >= 0 && index < 16)).toBe(true)
    }),
  )

  it.effect("excludes the server selection from the client selection", () =>
    Effect.gen(function* () {
      // Given
      const serverIndices = [0, 4, 8, 12]

      // When
      const clientIndices = yield* selectPokemonIndices(serverIndices).pipe(
        Random.withSeed("client-selection"),
      )

      // Then
      expect(clientIndices).toHaveLength(4)
      expect(clientIndices.every((index) => !serverIndices.includes(index))).toBe(true)
    }),
  )
})

describe("PokéAPI list boundary", () => {
  const fetch: typeof globalThis.fetch = Object.assign(
    (input: string | URL | globalThis.Request) => {
      expect(new Request(input).url).toBe("https://pokeapi.co/api/v2/pokemon?limit=16&offset=0")
      return Promise.resolve(Response.json(pokemonListPayload))
    },
    { preconnect() {} },
  )

  layer(makeFetchLayer(fetch))((tests) => {
    tests.effect("fetches exactly sixteen Pokémon names", () =>
      Effect.gen(function* () {
        // When
        const list = yield* getPokemonList

        // Then
        expect(list).toHaveLength(16)
        expect(list[0]).toEqual({ index: 0, name: "pokemon-1" })
      }),
    )
  })
})

describe("PokéAPI boundary", () => {
  const successFetch: typeof globalThis.fetch = Object.assign(
    (input: string | URL | globalThis.Request) => {
      expect(new Request(input).url).toBe("https://pokeapi.co/api/v2/pokemon/pikachu")
      return Promise.resolve(Response.json(pikachuPayload))
    },
    { preconnect() {} },
  )

  layer(makeFetchLayer(successFetch))((tests) => {
    tests.effect("fetches and decodes a Pokémon through Effect HttpClient", () =>
      Effect.gen(function* () {
        // When
        const pokemon = yield* getPokemon("pikachu")

        // Then
        expect(pokemon.name).toBe("Pikachu")
        expect(pokemon.metrics).toEqual([
          { label: "Pokédex ID", value: "#25" },
          { label: "Type", value: "electric" },
          { label: "Base experience", value: "112" },
        ])
      }),
    )
  })

  const invalidFetch: typeof globalThis.fetch = Object.assign(
    () => Promise.resolve(Response.json({ ...pikachuPayload, id: "25" })),
    { preconnect() {} },
  )

  layer(makeFetchLayer(invalidFetch))((tests) => {
    tests.effect("returns a schema-tagged failure for an invalid response", () =>
      Effect.gen(function* () {
        // When
        const error = yield* getPokemon("pikachu").pipe(Effect.flip)

        // Then
        expect(error._tag).toBe("PokemonDataError")
        expect(error.message).toContain("id")
      }),
    )
  })

  const rejectedFetch: typeof globalThis.fetch = Object.assign(
    () => Promise.resolve(new Response("Not Found", { status: 404 })),
    { preconnect() {} },
  )

  layer(makeFetchLayer(rejectedFetch))((tests) => {
    tests.effect("returns a schema-tagged failure for a rejected status", () =>
      Effect.gen(function* () {
        // When
        const error = yield* getPokemon("missingno").pipe(Effect.flip)

        // Then
        expect(error._tag).toBe("PokemonRequestError")
        expect(error.message).toContain("404")
      }),
    )
  })
})

describe("effect-query integration", () => {
  it.effect(
    "runs the real PokéAPI Effect through a QueryClient",
    () =>
      Effect.gen(function* () {
        // Given
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

        // When
        const pokemon = yield* Effect.tryPromise(() =>
          queryClient.fetchQuery(pokemonQueries.detail("pikachu")),
        )

        // Then
        expect(pokemon).toMatchObject({ id: 25, name: "Pikachu" })
      }),
    10_000,
  )
})

function makeFetchLayer(fetch: typeof globalThis.fetch) {
  return FetchHttpClient.layer.pipe(Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetch)))
}
