type JsonRecord = Record<string, unknown>;

function hasToJson(value: object): value is object & { toJSON: () => JsonRecord } {
  return "toJSON" in value && typeof (value as { toJSON?: unknown }).toJSON === "function";
}

export function serializeRecord(value: unknown): JsonRecord {
  const source = value !== null && typeof value === "object" ? value : {};
  const record: JsonRecord = hasToJson(source) ? source.toJSON() : { ...(source as JsonRecord) };
  const idValue = record._id ?? record.id;

  delete record._id;
  if (idValue !== undefined) {
    record.id = String(idValue);
  }

  return record;
}
