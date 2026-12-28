import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";

import { TrimmedNonEmptyString } from "./baseSchemas.ts";
import { ProviderOptionSelections } from "./model.ts";
import { ProviderInstanceId } from "./providerInstance.ts";

const ModelSelectionWire = Schema.Struct({
  instanceId: ProviderInstanceId,
  model: TrimmedNonEmptyString,
  options: Schema.optionalKey(ProviderOptionSelections),
  /**
   * Set on a thread or draft using Custom Orchestration. The server replaces the rest of the
   * selection with the orchestrator in settings, so these fields only show the last one used.
   */
  orchestration: Schema.optionalKey(Schema.Literal("custom")),
});

const ModelSelectionSource = Schema.Struct({
  provider: Schema.optional(Schema.NullOr(Schema.String)).annotateKey({ advertiseNull: true }),
  instanceId: Schema.optional(Schema.NullOr(Schema.String)).annotateKey({ advertiseNull: true }),
  model: Schema.String,
  // Keep decoding array or object forms; advertised MCP JSON Schema uses the object map.
  options: Schema.optional(Schema.NullOr(ProviderOptionSelections)),
  orchestration: Schema.optional(Schema.Unknown),
});

export const ModelSelection = ModelSelectionSource.pipe(
  Schema.decodeTo(
    ModelSelectionWire,
    SchemaTransformation.transformEffect({
      decode: (raw) => {
        const base: Record<string, unknown> = {
          instanceId: raw.instanceId ?? raw.provider ?? undefined,
          model: raw.model,
        };
        if (raw.options !== undefined && raw.options !== null) base.options = raw.options;
        // Unknown modes read as none, so stored rows and other versions keep decoding.
        if (raw.orchestration === "custom") base.orchestration = raw.orchestration;
        return Effect.succeed(base as typeof ModelSelectionWire.Encoded);
      },
      encode: (value) => {
        const base: Record<string, unknown> = {
          instanceId: value.instanceId,
          model: value.model,
        };
        if (value.options !== undefined) base.options = value.options;
        if (value.orchestration !== undefined) base.orchestration = value.orchestration;
        return Effect.succeed(base as typeof ModelSelectionSource.Type);
      },
    }),
  ),
);
export type ModelSelection = typeof ModelSelection.Type;
