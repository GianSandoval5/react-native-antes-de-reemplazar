import { RepairStore } from "../../src/features/repairs/presentation/store";
import { repairCase } from "../support/fixtures";
import { MemoryRepository } from "../support/memoryRepository";

describe("estado observable", () => {
  it("carga, guarda y elimina tras confirmar el repositorio", async () => {
    const repo = new MemoryRepository([repairCase]);
    const store = new RepairStore(repo);
    const busy: boolean[] = [];
    store.subscribe(() => busy.push(store.snapshot().busy));
    expect(await store.refresh()).toBe(true);
    expect(await store.save({ ...repairCase, itemName: "Editado" })).toBe(true);
    expect(store.snapshot().cases[0].itemName).toBe("Editado");
    expect(await store.remove(repairCase.id)).toBe(true);
    expect(store.snapshot().cases).toEqual([]);
    expect(busy).toContain(true);
  });
  it("conserva datos confirmados y permite reintentar", async () => {
    const repo = new MemoryRepository([repairCase]);
    const store = new RepairStore(repo);
    await store.refresh();
    repo.error = new Error("Fallo simulado");
    expect(await store.save({ ...repairCase, itemName: "No" })).toBe(false);
    expect(store.snapshot().cases[0].itemName).toBe(repairCase.itemName);
    repo.error = null;
    expect(await store.save({ ...repairCase, itemName: "Sí" })).toBe(true);
  });
  it("evita operaciones superpuestas", async () => {
    let release: () => void = () => undefined;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    const repo = new MemoryRepository([repairCase]);
    repo.pending = pending;
    const store = new RepairStore(repo);
    const first = store.refresh();
    expect(await store.remove(repairCase.id)).toBe(false);
    release();
    await first;
    expect(store.snapshot().busy).toBe(false);
  });
});
