import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { NpProjectFile, NP_PROJECT_FILE_SCHEMA_URL } from "@np-code/contracts";

import { fromLenientJson } from "./schemaJson.ts";

export const NpProjectFileFromJson = fromLenientJson(NpProjectFile);

const decodeNpProjectFile = Schema.decodeExit(NpProjectFileFromJson);

export function parseNpProjectFile(contents: string): NpProjectFile | null {
  const decoded = decodeNpProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

export function buildNpProjectFileJsonSchema(): Record<string, unknown> {
  const document = Schema.toJsonSchemaDocument(NpProjectFile, { onExcessProperty: "error" });
  const jsonSchema: Record<string, unknown> = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: NP_PROJECT_FILE_SCHEMA_URL,
    ...document.schema,
  };
  if (document.definitions && Object.keys(document.definitions).length > 0) {
    jsonSchema.$defs = document.definitions;
  }
  return jsonSchema;
}
