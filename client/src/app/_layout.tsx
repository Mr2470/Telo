import { SettingsProvider } from "@/contex/settingscontex";
import { Stack } from "expo-router";
import React from "react";
export default function RootLayout() {
  return (
    <SettingsProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </SettingsProvider>
  );
}
