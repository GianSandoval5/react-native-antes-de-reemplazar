import {
  DataError,
  MobileLabRepairRepository,
  Transport,
} from "../../src/features/repairs/data/mobilelabRepository";
import {
  decodeRepairCase,
  encodeRepairCase,
} from "../../src/features/repairs/data/repairCaseDto";
import { repairCase } from "../support/fixtures";

const response = (value: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => value,
  }) as Response;

describe("DTO y repositorio HTTP", () => {
  it("serializa y recupera un caso compatible", () => {
    expect(decodeRepairCase(encodeRepairCase(repairCase))).toEqual(repairCase);
    expect(
      decodeRepairCase({ ...repairCase, attempts: undefined }).attempts,
    ).toEqual([]);
  });
  it("rechaza documentos, categorías y resultados incompatibles", () => {
    expect(() => decodeRepairCase(null)).toThrow("inválido");
    expect(() => decodeRepairCase({ ...repairCase, category: "car" })).toThrow(
      "categoría",
    );
    expect(() =>
      decodeRepairCase({
        ...repairCase,
        attempts: [
          {
            id: "a",
            title: "x",
            performedAt: "2026-11-30",
            cost: 0,
            outcome: "other",
          },
        ],
      }),
    ).toThrow("resultado");
  });
  it("usa GET, PUT y DELETE en las rutas declaradas", async () => {
    const calls: Array<[string, string]> = [];
    const transport: Transport = jest.fn(async (input, init) => {
      calls.push([String(input), init?.method || "GET"]);
      return response(init?.method === "PUT" ? {} : [repairCase]);
    });
    const repo = new MobileLabRepairRepository("http://local/", transport);
    await repo.list();
    await repo.save({ ...repairCase, id: "objeto 1" });
    await repo.remove("objeto 1");
    expect(calls).toEqual([
      ["http://local/api/repair-cases", "GET"],
      ["http://local/api/repair-cases/objeto%201", "PUT"],
      ["http://local/api/repair-cases/objeto%201", "DELETE"],
    ]);
  });
  it("traduce HTTP, red, timeout y JSON inválido", async () => {
    await expect(
      new MobileLabRepairRepository(
        "http://x",
        jest.fn(async () => response({}, 503)),
      ).list(),
    ).rejects.toThrow("503");
    await expect(
      new MobileLabRepairRepository(
        "http://x",
        jest.fn(async () => {
          throw new TypeError("offline");
        }),
      ).list(),
    ).rejects.toThrow("conectar");
    await expect(
      new MobileLabRepairRepository(
        "http://x",
        jest.fn(async () => response({})),
      ).list(),
    ).rejects.toThrow("colección");
    const invalid = {
      ok: true,
      status: 200,
      json: async () => {
        throw new Error("bad");
      },
    } as unknown as Response;
    await expect(
      new MobileLabRepairRepository(
        "http://x",
        jest.fn(async () => invalid),
      ).list(),
    ).rejects.toThrow("JSON");
    const slow: Transport = jest.fn(
      async (_input, init) =>
        new Promise((_resolve, reject) =>
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          ),
        ),
    );
    await expect(
      new MobileLabRepairRepository("http://x", slow, 5).list(),
    ).rejects.toBeInstanceOf(DataError);
  });
});
