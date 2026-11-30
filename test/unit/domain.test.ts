import {
  addAttempt,
  closeCase,
  daysOpen,
  recovered,
  totalCost,
  validateCase,
} from "../../src/features/repairs/domain/repairCase";
import { repairCase } from "../support/fixtures";

const attempt = {
  id: "a1",
  title: "Limpieza externa",
  performedAt: "2026-12-01T12:00:00.000Z",
  cost: 12.5,
  notes: "Sin abrir",
  outcome: "improved" as const,
};

describe("reglas de reparación", () => {
  it("valida el caso y rechaza campos o fechas inválidas", () => {
    expect(() => validateCase(repairCase)).not.toThrow();
    expect(() => validateCase({ ...repairCase, itemName: "" })).toThrow(
      "objeto",
    );
    expect(() => validateCase({ ...repairCase, openedAt: "ayer" })).toThrow(
      "fecha",
    );
  });
  it("agrega y actualiza intentos sin duplicarlos", () => {
    const added = addAttempt(repairCase, attempt);
    expect(added.attempts).toHaveLength(1);
    const updated = addAttempt(added, { ...attempt, notes: "Mejoró" });
    expect(updated.attempts).toHaveLength(1);
    expect(updated.attempts[0].notes).toBe("Mejoró");
  });
  it("valida costo y bloquea cambios tras el cierre", () => {
    expect(() => addAttempt(repairCase, { ...attempt, cost: -1 })).toThrow(
      "costo",
    );
    const closed = closeCase(addAttempt(repairCase, attempt), {
      result: "repaired",
      closedAt: "2026-12-02T12:00:00Z",
      note: "",
    });
    expect(() => addAttempt(closed, attempt)).toThrow("cerrado");
  });
  it("exige intento para recuperado y nota para descarte", () => {
    expect(() =>
      closeCase(repairCase, {
        result: "repaired",
        closedAt: "2026-12-02",
        note: "",
      }),
    ).toThrow("intento");
    expect(() =>
      closeCase(repairCase, {
        result: "discarded",
        closedAt: "2026-12-02",
        note: "",
      }),
    ).toThrow("Explica");
  });
  it("calcula costo, días y recuperación sin estimaciones", () => {
    const value = closeCase(addAttempt(repairCase, attempt), {
      result: "reused",
      closedAt: "2026-12-02",
      note: "Otro uso",
    });
    expect(totalCost(value)).toBe(12.5);
    expect(daysOpen(value, new Date("2026-12-03T12:00:00Z"))).toBe(3);
    expect(recovered(value)).toBe(true);
  });
});
