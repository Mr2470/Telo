import { SettingsProvider } from "@/contex/settingscontex";
import { Stack } from "expo-router";
import Head from "expo-router/head";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <Head>
          <title>Telo</title>
        </Head>

        <Stack screenOptions={{ headerShown: false }} />
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
