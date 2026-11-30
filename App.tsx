import React from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MobileLabRepairRepository } from "./src/features/repairs/data/mobilelabRepository";
import { RepairApp } from "./src/features/repairs/presentation/RepairApp";
import { RepairStore } from "./src/features/repairs/presentation/store";

const endpoint =
  process.env.EXPO_PUBLIC_MOBILELAB_URL ||
  (Platform.OS === "android"
    ? "http://10.0.2.2:4566"
    : "http://127.0.0.1:4566");
const store = new RepairStore(new MobileLabRepairRepository(endpoint));

export default function App() {
  return (
    <SafeAreaProvider>
      <RepairApp store={store} endpoint={endpoint} />
    </SafeAreaProvider>
  );
}
