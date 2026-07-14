import { Schema } from "effect"
import type { InferQueryErrorResult } from "effect-query"

export class PokemonRequestError extends Schema.TaggedErrorClass<PokemonRequestError>()(
  "PokemonRequestError",
  {
    message: Schema.String,
    pokemon: Schema.String,
  },
) {}

export class PokemonDataError extends Schema.TaggedErrorClass<PokemonDataError>()(
  "PokemonDataError",
  {
    message: Schema.String,
    pokemon: Schema.String,
  },
) {}

export const PokemonFailure = Schema.Union([PokemonRequestError, PokemonDataError])
export type PokemonFailure = typeof PokemonFailure.Type
export type PokemonQueryError = InferQueryErrorResult<PokemonFailure>
