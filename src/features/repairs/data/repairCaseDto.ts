import {
  AttemptOutcome,
  ItemCategory,
  RepairCase,
  ResolutionResult,
} from "../domain/repairCase";

const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Documento de reparación inválido");
  return value as Record<string, unknown>;
};
const text = (value: unknown, field: string) => {
  if (typeof value !== "string") throw new Error(`${field} inválido`);
  return value;
};
const number = (value: unknown, field: string) => {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new Error(`${field} inválido`);
  return value;
};
const oneOf = <T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): T => {
  if (typeof value !== "string" || !allowed.includes(value as T))
    throw new Error(`${field} inválido`);
  return value as T;
};

export const decodeRepairCase = (value: unknown): RepairCase => {
  const v = object(value);
  const attempts = (Array.isArray(v.attempts) ? v.attempts : []).map((raw) => {
    const item = object(raw);
    return {
      id: text(item.id, "id del intento"),
      title: text(item.title, "acción"),
      performedAt: text(item.performedAt, "fecha del intento"),
      cost: number(item.cost, "costo"),
      notes: typeof item.notes === "string" ? item.notes : "",
      outcome: oneOf<AttemptOutcome>(
        item.outcome,
        ["pending", "improved", "failed"],
        "resultado del intento",
      ),
    };
  });
  const resolution =
    v.resolution == null
      ? null
      : (() => {
          const item = object(v.resolution);
          return {
            result: oneOf<ResolutionResult>(
              item.result,
              ["repaired", "reused", "replaced", "discarded"],
              "resultado final",
            ),
            closedAt: text(item.closedAt, "fecha de cierre"),
            note: typeof item.note === "string" ? item.note : "",
          };
        })();
  return {
    id: text(v.id, "id"),
    itemName: text(v.itemName, "objeto"),
    category: oneOf<ItemCategory>(
      v.category,
      ["electronics", "appliance", "furniture", "other"],
      "categoría",
    ),
    issue: text(v.issue, "problema"),
    openedAt: text(v.openedAt, "fecha de registro"),
    status: oneOf(v.status, ["open", "closed"] as const, "estado"),
    attempts,
    resolution,
  };
};

export const encodeRepairCase = (value: RepairCase): Record<string, unknown> =>
  JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
