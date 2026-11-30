import { RepairCase, RepairRepository } from "../domain/repairCase";
import { decodeRepairCase, encodeRepairCase } from "./repairCaseDto";

export type Transport = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;
export class DataError extends Error {}

export class MobileLabRepairRepository implements RepairRepository {
  private readonly base: string;
  constructor(
    baseUrl: string,
    private readonly transport: Transport = fetch,
    private readonly timeoutMs = 8000,
  ) {
    this.base = baseUrl.replace(/\/$/, "");
  }
  private async request(path: string, init?: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.transport(`${this.base}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          "content-type": "application/json",
          ...(init?.headers || {}),
        },
      });
      if (!response.ok)
        throw new DataError(`MobileLab respondió HTTP ${response.status}`);
      return response;
    } catch (error) {
      if (error instanceof DataError) throw error;
      if (error instanceof Error && error.name === "AbortError")
        throw new DataError("MobileLab agotó el tiempo de espera");
      throw new DataError("No se pudo conectar con MobileLab");
    } finally {
      clearTimeout(timer);
    }
  }
  async list(): Promise<RepairCase[]> {
    const response = await this.request("/api/repair-cases");
    let value: unknown;
    try {
      value = await response.json();
    } catch {
      throw new DataError("MobileLab devolvió JSON inválido");
    }
    if (!Array.isArray(value))
      throw new DataError("MobileLab no devolvió una colección");
    try {
      return value.map(decodeRepairCase);
    } catch (error) {
      throw new DataError(
        error instanceof Error ? error.message : "Documento incompatible",
      );
    }
  }
  async save(value: RepairCase): Promise<void> {
    await this.request(`/api/repair-cases/${encodeURIComponent(value.id)}`, {
      method: "PUT",
      body: JSON.stringify(encodeRepairCase(value)),
    });
  }
  async remove(id: string): Promise<void> {
    await this.request(`/api/repair-cases/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }
}
