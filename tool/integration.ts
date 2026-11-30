import { MobileLabRepairRepository } from "../src/features/repairs/data/mobilelabRepository";

const [base, phase] = process.argv.slice(2);
if (!base || !phase) throw new Error("Uso: integration <url> <write|restart>");
const repo = new MobileLabRepairRepository(base, fetch, 3000);
const id = "integration-repair";

async function main() {
  if (phase === "write") {
    await repo.save({
      id,
      itemName: "Objeto sintético",
      category: "other",
      issue: "Validar persistencia",
      openedAt: "2026-11-30T12:00:00.000Z",
      status: "closed",
      attempts: [
        {
          id: "a",
          title: "Prueba del adaptador",
          performedAt: "2026-11-30T13:00:00.000Z",
          cost: 5,
          notes: "Dato sintético",
          outcome: "improved",
        },
      ],
      resolution: {
        result: "reused",
        closedAt: "2026-11-30T14:00:00.000Z",
        note: "Uso alternativo",
      },
    });
  } else {
    const values = await repo.list();
    const item = values.find((value) => value.id === id);
    if (
      !item ||
      item.attempts[0]?.notes !== "Dato sintético" ||
      item.resolution?.result !== "reused"
    )
      throw new Error("Los datos no sobrevivieron al reinicio");
    await repo.remove(id);
  }
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
