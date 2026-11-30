import {
  RepairCase,
  RepairRepository,
} from "../../src/features/repairs/domain/repairCase";

export class MemoryRepository implements RepairRepository {
  values: RepairCase[];
  error: Error | null = null;
  pending: Promise<void> = Promise.resolve();
  constructor(seed: RepairCase[] = []) {
    this.values = [...seed];
  }
  async list() {
    await this.pending;
    if (this.error) throw this.error;
    return [...this.values];
  }
  async save(value: RepairCase) {
    await this.pending;
    if (this.error) throw this.error;
    const index = this.values.findIndex((item) => item.id === value.id);
    if (index < 0) this.values.unshift(value);
    else this.values[index] = value;
  }
  async remove(id: string) {
    await this.pending;
    if (this.error) throw this.error;
    this.values = this.values.filter((item) => item.id !== id);
  }
}
