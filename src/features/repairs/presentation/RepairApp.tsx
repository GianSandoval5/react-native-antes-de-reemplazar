import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ItemCategory,
  RepairAttempt,
  RepairCase,
  ResolutionResult,
  addAttempt,
  closeCase,
  daysOpen,
  recovered,
  totalCost,
  validateAttempt,
  validateCase,
} from "../domain/repairCase";
import { RepairStore } from "./store";

type Screen =
  | { name: "home" }
  | { name: "case"; id: string }
  | { name: "caseForm"; id?: string }
  | { name: "attemptForm"; id: string }
  | { name: "close"; id: string }
  | { name: "insights" };
const ink = "#18312D",
  forest = "#255B4D",
  sage = "#DCE9E1",
  cream = "#F8F4EA",
  amber = "#E59B45";
const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const today = () => new Date().toISOString().slice(0, 10);
const categoryLabel: Record<ItemCategory, string> = {
  electronics: "Electrónica",
  appliance: "Electrodoméstico",
  furniture: "Mueble",
  other: "Otro",
};
const resolutionLabel: Record<ResolutionResult, string> = {
  repaired: "Reparado",
  reused: "Reutilizado",
  replaced: "Reemplazado",
  discarded: "Descartado",
};

export function RepairApp({
  store,
  endpoint,
}: {
  store: RepairStore;
  endpoint: string;
}) {
  const [, render] = useState(0);
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  useEffect(() => store.subscribe(() => render((value) => value + 1)), [store]);
  useEffect(() => {
    void store.refresh();
  }, [store]);
  const state = store.snapshot();
  const repair =
    "id" in screen && typeof screen.id === "string"
      ? store.byId(screen.id)
      : undefined;
  const goHome = () => setScreen({ name: "home" });
  if (screen.name === "caseForm")
    return (
      <CaseForm
        initial={screen.id ? store.byId(screen.id) : undefined}
        onBack={goHome}
        onSave={async (value) => {
          if (await store.save(value))
            setScreen({ name: "case", id: value.id });
        }}
      />
    );
  if (screen.name === "attemptForm" && repair)
    return (
      <AttemptForm
        onBack={() => setScreen({ name: "case", id: repair.id })}
        onSave={async (attempt) => {
          if (await store.save(addAttempt(repair, attempt)))
            setScreen({ name: "case", id: repair.id });
        }}
      />
    );
  if (screen.name === "close" && repair)
    return (
      <CloseForm
        repair={repair}
        busy={state.busy}
        onBack={() => setScreen({ name: "case", id: repair.id })}
        onSave={async (value) => {
          if (await store.save(value))
            setScreen({ name: "case", id: repair.id });
        }}
      />
    );
  if (screen.name === "insights")
    return <Insights cases={state.cases} onBack={goHome} />;
  if (screen.name === "case" && repair)
    return (
      <CaseDetail
        repair={repair}
        busy={state.busy}
        error={state.error}
        onBack={goHome}
        onEdit={() => setScreen({ name: "caseForm", id: repair.id })}
        onAttempt={() => setScreen({ name: "attemptForm", id: repair.id })}
        onClose={() => setScreen({ name: "close", id: repair.id })}
        onDelete={() =>
          Alert.alert(
            "Eliminar caso",
            "Se eliminarán también los intentos y el resultado.",
            [
              { text: "Cancelar", style: "cancel" },
              {
                text: "Eliminar",
                style: "destructive",
                onPress: async () => {
                  if (await store.remove(repair.id)) goHome();
                },
              },
            ],
          )
        }
      />
    );
  return (
    <Home
      state={state}
      endpoint={endpoint}
      store={store}
      onNew={() => setScreen({ name: "caseForm" })}
      onOpen={(id) => setScreen({ name: "case", id })}
      onInsights={() => setScreen({ name: "insights" })}
    />
  );
}

function Home({
  state,
  endpoint,
  store,
  onNew,
  onOpen,
  onInsights,
}: {
  state: ReturnType<RepairStore["snapshot"]>;
  endpoint: string;
  store: RepairStore;
  onNew: () => void;
  onOpen: (id: string) => void;
  onInsights: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title="Antes de Reemplazar"
        subtitle="Observa, intenta y decide con evidencia"
        action="Balance"
        onAction={onInsights}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>REGISTRA · INTENTA · APRENDE</Text>
          <Text style={styles.heroTitle}>
            Una pausa útil antes de comprar otro.
          </Text>
          <Text style={styles.heroBody}>
            Documenta el problema, las acciones realizadas y el resultado real.
            No ofrece diagnósticos técnicos.
          </Text>
        </View>
        <View style={styles.endpoint}>
          <Text style={styles.endpointText}>Sandbox local: {endpoint}</Text>
        </View>
        {state.busy && state.cases.length === 0 ? (
          <ActivityIndicator
            accessibilityLabel="Cargando casos"
            color={forest}
            size="large"
          />
        ) : null}
        {state.error && state.cases.length === 0 ? (
          <Empty
            title="No pudimos abrir el registro"
            body={state.error}
            action="Reintentar"
            onPress={() => void store.refresh()}
          />
        ) : null}
        {!state.busy && !state.error && state.cases.length === 0 ? (
          <Empty
            title="Empieza por un objeto"
            body="Describe qué dejó de funcionar y registra solo acciones seguras para ti."
            action="Registrar objeto"
            onPress={onNew}
          />
        ) : null}
        {state.error && state.cases.length > 0 ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {state.error}
          </Text>
        ) : null}
        {state.cases.map((item) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Abrir ${item.itemName}`}
            key={item.id}
            style={styles.card}
            onPress={() => onOpen(item.id)}
          >
            <View style={styles.cardTop}>
              <Text style={styles.cardTitle}>{item.itemName}</Text>
              <Pill
                text={
                  item.status === "open"
                    ? `${daysOpen(item, new Date())} días`
                    : resolutionLabel[item.resolution!.result]
                }
                tone={
                  item.status === "open"
                    ? "amber"
                    : recovered(item)
                      ? "green"
                      : "coral"
                }
              />
            </View>
            <Text style={styles.muted}>{item.issue}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.meta}>{categoryLabel[item.category]}</Text>
              <Text style={styles.meta}>{item.attempts.length} intentos</Text>
              <Text style={styles.meta}>S/ {totalCost(item).toFixed(2)}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Registrar nuevo objeto"
        style={styles.fab}
        onPress={onNew}
      >
        <Text style={styles.fabText}>＋ Registrar objeto</Text>
      </Pressable>
    </SafeAreaView>
  );
}

function CaseDetail({
  repair,
  busy,
  error,
  onBack,
  onEdit,
  onAttempt,
  onClose,
  onDelete,
}: {
  repair: RepairCase;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onEdit: () => void;
  onAttempt: () => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title={repair.itemName}
        subtitle={categoryLabel[repair.category]}
        onBack={onBack}
      />
      <ScrollView contentContainerStyle={styles.page}>
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <View style={styles.problem}>
          <Text style={styles.eyebrow}>PROBLEMA OBSERVADO</Text>
          <Text style={styles.problemText}>{repair.issue}</Text>
          <Text style={styles.notice}>
            No abras ni manipules equipos si existe riesgo eléctrico, térmico,
            químico o mecánico. Busca ayuda profesional.
          </Text>
        </View>
        <View style={styles.stats}>
          <Stat value={`${repair.attempts.length}`} label="intentos" />
          <Stat
            value={`S/ ${totalCost(repair).toFixed(0)}`}
            label="registrados"
          />
          <Stat value={`${daysOpen(repair, new Date())}`} label="días" />
        </View>
        {repair.status === "open" ? (
          <>
            <Button
              label="Registrar un intento"
              disabled={busy}
              onPress={onAttempt}
            />
            <Button
              secondary
              label="Cerrar y documentar decisión"
              disabled={busy}
              onPress={onClose}
            />
          </>
        ) : (
          <View style={styles.resolution}>
            <Text style={styles.eyebrow}>RESULTADO FINAL</Text>
            <Text style={styles.resolutionTitle}>
              {resolutionLabel[repair.resolution!.result]}
            </Text>
            <Text style={styles.muted}>
              {repair.resolution!.note || "Sin nota adicional"}
            </Text>
          </View>
        )}
        <Section title="Historial de intentos" />
        {repair.attempts.length === 0 ? (
          <InlineEmpty text="Todavía no registraste ninguna acción." />
        ) : (
          repair.attempts.map((item) => (
            <View key={item.id} style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.muted}>
                  {item.performedAt.slice(0, 10)} · S/ {item.cost.toFixed(2)}
                </Text>
                <Text style={styles.muted}>{item.notes || "Sin nota"}</Text>
              </View>
              <Pill
                text={
                  item.outcome === "improved"
                    ? "Mejoró"
                    : item.outcome === "failed"
                      ? "No funcionó"
                      : "Pendiente"
                }
                tone={
                  item.outcome === "improved"
                    ? "green"
                    : item.outcome === "failed"
                      ? "coral"
                      : "amber"
                }
              />
            </View>
          ))
        )}
        <View style={styles.split}>
          <Button
            secondary
            label="Editar"
            disabled={busy || repair.status === "closed"}
            onPress={onEdit}
          />
          <Button
            secondary
            label="Eliminar"
            disabled={busy}
            onPress={onDelete}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function CaseForm({
  initial,
  onBack,
  onSave,
}: {
  initial?: RepairCase;
  onBack: () => void;
  onSave: (value: RepairCase) => void;
}) {
  const [name, setName] = useState(initial?.itemName || "");
  const [issue, setIssue] = useState(initial?.issue || "");
  const [category, setCategory] = useState<ItemCategory>(
    initial?.category || "electronics",
  );
  const [date, setDate] = useState(initial?.openedAt.slice(0, 10) || today());
  const [error, setError] = useState("");
  const submit = () => {
    try {
      const value: RepairCase = {
        id: initial?.id || uid(),
        itemName: name.trim(),
        category,
        issue: issue.trim(),
        openedAt: new Date(`${date}T12:00:00.000Z`).toISOString(),
        status: initial?.status || "open",
        attempts: initial?.attempts || [],
        resolution: initial?.resolution || null,
      };
      validateCase(value);
      void onSave(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Datos inválidos");
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title={initial ? "Editar objeto" : "Nuevo objeto"}
        subtitle="Registra lo que realmente observas"
        onBack={onBack}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Field
          label="Objeto"
          value={name}
          onChangeText={setName}
          maxLength={80}
        />
        <Field
          label="Problema observado"
          value={issue}
          onChangeText={setIssue}
          multiline
          maxLength={280}
        />
        <Text style={styles.label}>Categoría</Text>
        <Choice
          values={
            ["electronics", "appliance", "furniture", "other"] as ItemCategory[]
          }
          current={category}
          label={(value) => categoryLabel[value]}
          onChange={setCategory}
        />
        <Field
          label="Fecha de registro (AAAA-MM-DD)"
          value={date}
          onChangeText={setDate}
        />
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Button label="Guardar caso" onPress={submit} />
      </ScrollView>
    </SafeAreaView>
  );
}

function AttemptForm({
  onBack,
  onSave,
}: {
  onBack: () => void;
  onSave: (value: RepairAttempt) => void;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today());
  const [cost, setCost] = useState("0");
  const [notes, setNotes] = useState("");
  const [outcome, setOutcome] = useState<RepairAttempt["outcome"]>("pending");
  const [error, setError] = useState("");
  const submit = () => {
    try {
      const value: RepairAttempt = {
        id: uid(),
        title: title.trim(),
        performedAt: new Date(`${date}T12:00:00.000Z`).toISOString(),
        cost: Number(cost),
        notes: notes.trim(),
        outcome,
      };
      validateAttempt(value);
      void onSave(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Datos inválidos");
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title="Registrar intento"
        subtitle="Una acción y su resultado observable"
        onBack={onBack}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Field label="Acción realizada" value={title} onChangeText={setTitle} />
        <Field label="Fecha (AAAA-MM-DD)" value={date} onChangeText={setDate} />
        <Field
          label="Costo registrado"
          value={cost}
          onChangeText={setCost}
          keyboardType="decimal-pad"
        />
        <Field
          label="Nota opcional"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
        <Text style={styles.label}>Resultado</Text>
        <Choice
          values={
            ["pending", "improved", "failed"] as RepairAttempt["outcome"][]
          }
          current={outcome}
          label={(value) =>
            value === "pending"
              ? "Pendiente"
              : value === "improved"
                ? "Mejoró"
                : "No funcionó"
          }
          onChange={setOutcome}
        />
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Button label="Guardar intento" onPress={submit} />
      </ScrollView>
    </SafeAreaView>
  );
}

function CloseForm({
  repair,
  busy,
  onBack,
  onSave,
}: {
  repair: RepairCase;
  busy: boolean;
  onBack: () => void;
  onSave: (value: RepairCase) => void;
}) {
  const [result, setResult] = useState<ResolutionResult>("repaired");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const submit = () => {
    try {
      void onSave(
        closeCase(repair, { result, note, closedAt: new Date().toISOString() }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cerrar");
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title="Cerrar el caso"
        subtitle="Documenta la decisión, sin juzgarla"
        onBack={onBack}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.formTitle}>{repair.itemName}</Text>
        <Text style={styles.muted}>
          Elige el resultado real. Los conteos no estiman emisiones, ahorro ni
          vida útil.
        </Text>
        <Choice
          values={
            [
              "repaired",
              "reused",
              "replaced",
              "discarded",
            ] as ResolutionResult[]
          }
          current={result}
          label={(value) => resolutionLabel[value]}
          onChange={setResult}
        />
        <Field
          label="Nota de cierre"
          value={note}
          onChangeText={setNote}
          multiline
        />
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Button label="Guardar resultado" disabled={busy} onPress={submit} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Insights({
  cases,
  onBack,
}: {
  cases: RepairCase[];
  onBack: () => void;
}) {
  const closed = cases.filter((item) => item.status === "closed");
  const recoveredCount = closed.filter(recovered).length;
  const attempts = cases.reduce((sum, item) => sum + item.attempts.length, 0);
  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title="Balance de decisiones"
        subtitle="Conteos simples de tu registro"
        onBack={onBack}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Aprender antes de reemplazar.</Text>
          <Text style={styles.heroBody}>
            Sin equivalencias de CO₂, dinero ahorrado ni impacto inventado.
          </Text>
        </View>
        <View style={styles.stats}>
          <Stat
            value={`${cases.filter((item) => item.status === "open").length}`}
            label="abiertos"
          />
          <Stat value={`${recoveredCount}`} label="recuperados" />
          <Stat value={`${attempts}`} label="intentos" />
        </View>
        <Section title="Casos cerrados" />
        {closed.length === 0 ? (
          <InlineEmpty text="Cierra un caso para comenzar el balance." />
        ) : (
          closed.map((item) => (
            <View key={item.id} style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.itemName}</Text>
                <Text style={styles.muted}>
                  {item.resolution!.closedAt.slice(0, 10)}
                </Text>
              </View>
              <Pill
                text={resolutionLabel[item.resolution!.result]}
                tone={recovered(item) ? "green" : "coral"}
              />
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Header({
  title,
  subtitle,
  onBack,
  action,
  onAction,
}: {
  title: string;
  subtitle: string;
  onBack?: () => void;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={styles.back}
          onPress={onBack}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.headerTitle}>{title}</Text>
        <Text style={styles.headerSub} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction}>
          <Text style={styles.headerAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
function Field(
  props: React.ComponentProps<typeof TextInput> & { label: string },
) {
  const { label, ...input } = props;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#718079"
        style={[styles.input, input.multiline && styles.multiline]}
        {...input}
      />
    </View>
  );
}
function Button({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={[
        styles.button,
        secondary && styles.buttonSecondary,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
    >
      <Text
        style={[styles.buttonText, secondary && styles.buttonSecondaryText]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
function Choice<T extends string>({
  values,
  current,
  label,
  onChange,
}: {
  values: T[];
  current: T;
  label: (value: T) => string;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.choiceWrap}>
      {values.map((value) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: current === value }}
          key={value}
          style={[styles.choice, current === value && styles.choiceActive]}
          onPress={() => onChange(value)}
        >
          <Text
            style={[
              styles.choiceText,
              current === value && styles.choiceTextActive,
            ]}
          >
            {label(value)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
function Pill({
  text,
  tone,
}: {
  text: string;
  tone: "green" | "amber" | "coral";
}) {
  return (
    <View
      style={[
        styles.pill,
        tone === "green"
          ? styles.pillGreen
          : tone === "amber"
            ? styles.pillAmber
            : styles.pillCoral,
      ]}
    >
      <Text style={styles.pillText}>{text}</Text>
    </View>
  );
}
function Empty({
  title,
  body,
  action,
  onPress,
}: {
  title: string;
  body: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyIcon}>↻</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={[styles.muted, { textAlign: "center" }]}>{body}</Text>
      <Button label={action} onPress={onPress} />
    </View>
  );
}
function InlineEmpty({ text }: { text: string }) {
  return (
    <View style={styles.inlineEmpty}>
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
}
function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}
function Section({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: cream },
  header: {
    backgroundColor: ink,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: { color: "white", fontSize: 22, fontWeight: "900" },
  headerSub: { color: "#C3D6D0", marginTop: 2 },
  headerAction: { color: "#F6C27C", fontWeight: "900", padding: 8 },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#34544D",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { color: "white", fontSize: 32, lineHeight: 34 },
  page: { padding: 20, paddingBottom: 110, gap: 14 },
  hero: { backgroundColor: forest, borderRadius: 26, padding: 22, gap: 9 },
  eyebrow: {
    color: amber,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: "white",
    fontSize: 29,
    fontWeight: "900",
    lineHeight: 34,
  },
  heroBody: { color: "#E1ECE8", fontSize: 16, lineHeight: 22 },
  endpoint: {
    alignSelf: "flex-start",
    backgroundColor: sage,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  endpointText: { color: forest, fontSize: 12, fontWeight: "700" },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: "#E4DED3",
  },
  cardTop: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  cardTitle: { flex: 1, color: ink, fontSize: 19, fontWeight: "900" },
  muted: { color: "#5F706B", lineHeight: 20 },
  metaRow: { flexDirection: "row", gap: 12, flexWrap: "wrap" },
  meta: { color: forest, fontWeight: "800", fontSize: 12 },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    backgroundColor: amber,
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 14,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  fabText: { color: ink, fontWeight: "900" },
  problem: { backgroundColor: forest, borderRadius: 22, padding: 20, gap: 10 },
  problemText: {
    color: "white",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 29,
  },
  notice: { color: "#F6D6B2", lineHeight: 20 },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, backgroundColor: sage, padding: 14, borderRadius: 16 },
  statValue: { fontSize: 22, fontWeight: "900", color: forest },
  button: {
    backgroundColor: forest,
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    flex: 1,
  },
  buttonSecondary: {
    backgroundColor: sage,
    borderWidth: 1,
    borderColor: "#B8CEC4",
  },
  buttonText: { color: "white", fontWeight: "900", fontSize: 16 },
  buttonSecondaryText: { color: forest },
  disabled: { opacity: 0.45 },
  sectionTitle: { marginTop: 8, fontSize: 21, fontWeight: "900", color: ink },
  rowCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowTitle: { fontWeight: "900", color: ink, fontSize: 16 },
  pill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 },
  pillGreen: { backgroundColor: "#D5EADF" },
  pillAmber: { backgroundColor: "#F8E4C5" },
  pillCoral: { backgroundColor: "#F7DCD5" },
  pillText: { fontSize: 12, fontWeight: "900", color: ink },
  split: { flexDirection: "row", gap: 10 },
  field: { gap: 7 },
  label: { color: ink, fontWeight: "900" },
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#D6D0C5",
    borderRadius: 14,
    padding: 14,
    color: ink,
    fontSize: 16,
  },
  multiline: { minHeight: 92, textAlignVertical: "top" },
  error: {
    color: "#9C2F23",
    backgroundColor: "#FBE1DB",
    padding: 12,
    borderRadius: 12,
    fontWeight: "700",
  },
  choiceWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: {
    minWidth: "46%",
    flexGrow: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: "#BDCBC5",
    borderRadius: 14,
    alignItems: "center",
  },
  choiceActive: { backgroundColor: forest, borderColor: forest },
  choiceText: { color: forest, fontWeight: "800" },
  choiceTextActive: { color: "white" },
  empty: { alignItems: "center", gap: 13, padding: 30 },
  emptyIcon: { fontSize: 52, color: amber },
  inlineEmpty: { backgroundColor: sage, padding: 18, borderRadius: 16 },
  resolution: {
    backgroundColor: "white",
    borderRadius: 22,
    padding: 20,
    gap: 8,
  },
  resolutionTitle: { color: forest, fontSize: 30, fontWeight: "900" },
  formTitle: { fontSize: 28, fontWeight: "900", color: ink },
});
