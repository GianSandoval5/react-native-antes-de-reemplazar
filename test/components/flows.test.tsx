import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { RepairApp } from "../../src/features/repairs/presentation/RepairApp";
import { RepairStore } from "../../src/features/repairs/presentation/store";
import { repairCase } from "../support/fixtures";
import { MemoryRepository } from "../support/memoryRepository";

const setup = (items = [repairCase]) => {
  const repo = new MemoryRepository(items);
  const store = new RepairStore(repo);
  return {
    ...render(<RepairApp store={store} endpoint="http://test" />),
    repo,
    store,
  };
};

describe("flujos críticos", () => {
  it("muestra vacío y valida el alta", async () => {
    const view = setup([]);
    await waitFor(() =>
      expect(view.getByText("Empieza por un objeto")).toBeTruthy(),
    );
    fireEvent.press(view.getByText("Registrar objeto"));
    fireEvent.press(view.getByText("Guardar caso"));
    expect(view.getByRole("alert")).toHaveTextContent(
      "El objeto es obligatorio",
    );
  });
  it("abre detalle y registra un intento", async () => {
    const view = setup();
    await waitFor(() =>
      expect(view.getByText("Parlante portátil")).toBeTruthy(),
    );
    fireEvent.press(view.getByLabelText("Abrir Parlante portátil"));
    fireEvent.press(view.getByText("Registrar un intento"));
    fireEvent.changeText(
      view.getByLabelText("Acción realizada"),
      "Limpiar conectores",
    );
    fireEvent.changeText(view.getByLabelText("Costo registrado"), "8");
    fireEvent.press(view.getByText("Mejoró"));
    fireEvent.press(view.getByText("Guardar intento"));
    await waitFor(() =>
      expect(view.getByText("Limpiar conectores")).toBeTruthy(),
    );
    expect(view.store.snapshot().cases[0].attempts).toHaveLength(1);
  });
  it("valida y completa el cierre recuperado", async () => {
    const view = setup();
    await waitFor(() =>
      expect(view.getByText("Parlante portátil")).toBeTruthy(),
    );
    fireEvent.press(view.getByLabelText("Abrir Parlante portátil"));
    fireEvent.press(view.getByText("Cerrar y documentar decisión"));
    fireEvent.press(view.getByText("Guardar resultado"));
    expect(view.getByRole("alert")).toHaveTextContent(/al menos un intento/i);
    fireEvent.press(view.getByLabelText("Volver"));
    fireEvent.press(view.getByText("Registrar un intento"));
    fireEvent.changeText(
      view.getByLabelText("Acción realizada"),
      "Revisión profesional",
    );
    fireEvent.press(view.getByText("Guardar intento"));
    await waitFor(() =>
      expect(view.getByText("Revisión profesional")).toBeTruthy(),
    );
    fireEvent.press(view.getByText("Cerrar y documentar decisión"));
    fireEvent.press(view.getByText("Guardar resultado"));
    await waitFor(() => expect(view.getByText("RESULTADO FINAL")).toBeTruthy());
    expect(view.store.snapshot().cases[0].status).toBe("closed");
  });
});
