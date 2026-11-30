import { RepairCase, RepairRepository } from "../domain/repairCase";

export interface RepairState {
  cases: RepairCase[];
  busy: boolean;
  error: string | null;
}

export class RepairStore {
  private state: RepairState = { cases: [], busy: false, error: null };
  private listeners = new Set<() => void>();
  constructor(private readonly repository: RepairRepository) {}
  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  byId = (id: string) => this.state.cases.find((item) => item.id === id);
  private emit(state: RepairState) {
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }
  private message(error: unknown) {
    return error instanceof Error
      ? error.message
      : "Ocurrió un error inesperado";
  }
  async refresh() {
    if (this.state.busy) return false;
    this.emit({ ...this.state, busy: true, error: null });
    try {
      const cases = await this.repository.list();
      cases.sort(
        (a, b) =>
          Number(a.status === "closed") - Number(b.status === "closed") ||
          Date.parse(b.openedAt) - Date.parse(a.openedAt),
      );
      this.emit({ cases, busy: false, error: null });
      return true;
    } catch (error) {
      this.emit({ ...this.state, busy: false, error: this.message(error) });
      return false;
    }
  }
  async save(value: RepairCase) {
    if (this.state.busy) return false;
    this.emit({ ...this.state, busy: true, error: null });
    try {
      await this.repository.save(value);
      const exists = this.state.cases.some((item) => item.id === value.id);
      const cases = exists
        ? this.state.cases.map((item) => (item.id === value.id ? value : item))
        : [value, ...this.state.cases];
      this.emit({ cases, busy: false, error: null });
      return true;
    } catch (error) {
      this.emit({ ...this.state, busy: false, error: this.message(error) });
      return false;
    }
  }
  async remove(id: string) {
    if (this.state.busy) return false;
    this.emit({ ...this.state, busy: true, error: null });
    try {
      await this.repository.remove(id);
      this.emit({
        cases: this.state.cases.filter((item) => item.id !== id),
        busy: false,
        error: null,
      });
      return true;
    } catch (error) {
      this.emit({ ...this.state, busy: false, error: this.message(error) });
      return false;
    }
  }
}
