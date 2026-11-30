export type ItemCategory = "electronics" | "appliance" | "furniture" | "other";
export type AttemptOutcome = "pending" | "improved" | "failed";
export type ResolutionResult = "repaired" | "reused" | "replaced" | "discarded";

export interface RepairAttempt {
  id: string;
  title: string;
  performedAt: string;
  cost: number;
  notes: string;
  outcome: AttemptOutcome;
}

export interface Resolution {
  result: ResolutionResult;
  closedAt: string;
  note: string;
}

export interface RepairCase {
  id: string;
  itemName: string;
  category: ItemCategory;
  issue: string;
  openedAt: string;
  status: "open" | "closed";
  attempts: RepairAttempt[];
  resolution: Resolution | null;
}

export interface RepairRepository {
  list(): Promise<RepairCase[]>;
  save(value: RepairCase): Promise<void>;
  remove(id: string): Promise<void>;
}

const required = (value: string, label: string) => {
  if (!value.trim()) throw new Error(`${label} es obligatorio`);
};

const validDate = (value: string, label: string) => {
  if (Number.isNaN(Date.parse(value))) throw new Error(`${label} no es válida`);
};

export const validateCase = (value: RepairCase) => {
  required(value.id, "El identificador");
  required(value.itemName, "El objeto");
  required(value.issue, "El problema");
  validDate(value.openedAt, "La fecha de registro");
  if (value.itemName.trim().length > 80)
    throw new Error("El nombre admite hasta 80 caracteres");
  if (value.issue.trim().length > 280)
    throw new Error("El problema admite hasta 280 caracteres");
};

export const validateAttempt = (value: RepairAttempt) => {
  required(value.title, "La acción");
  validDate(value.performedAt, "La fecha del intento");
  if (!Number.isFinite(value.cost) || value.cost < 0 || value.cost > 99999)
    throw new Error("El costo debe estar entre 0 y 99999");
};

export const addAttempt = (
  repair: RepairCase,
  attempt: RepairAttempt,
): RepairCase => {
  if (repair.status === "closed") throw new Error("El caso ya está cerrado");
  validateAttempt(attempt);
  const exists = repair.attempts.some((item) => item.id === attempt.id);
  return {
    ...repair,
    attempts: exists
      ? repair.attempts.map((item) => (item.id === attempt.id ? attempt : item))
      : [attempt, ...repair.attempts],
  };
};

export const closeCase = (
  repair: RepairCase,
  resolution: Resolution,
): RepairCase => {
  if (repair.status === "closed") throw new Error("El caso ya está cerrado");
  validDate(resolution.closedAt, "La fecha de cierre");
  if (
    (resolution.result === "repaired" || resolution.result === "reused") &&
    repair.attempts.length === 0
  )
    throw new Error(
      "Registra al menos un intento antes de indicar que se recuperó",
    );
  if (
    (resolution.result === "replaced" || resolution.result === "discarded") &&
    !resolution.note.trim()
  )
    throw new Error("Explica brevemente por qué terminó así");
  return {
    ...repair,
    status: "closed",
    resolution: { ...resolution, note: resolution.note.trim() },
  };
};

export const totalCost = (repair: RepairCase) =>
  repair.attempts.reduce((sum, item) => sum + item.cost, 0);
export const daysOpen = (repair: RepairCase, now: Date) =>
  Math.max(
    0,
    Math.floor((now.getTime() - Date.parse(repair.openedAt)) / 86400000),
  );
export const recovered = (repair: RepairCase) =>
  repair.resolution?.result === "repaired" ||
  repair.resolution?.result === "reused";
