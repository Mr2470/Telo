import { Stack } from "expo-router";
import React from "react";
export default function MainLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "black" },
        animation: "fade",
      }}
    >
      <Stack.Screen name="main" />
      <Stack.Screen name="chatpage" />
      <Stack.Screen name="userprofile" />
      <Stack.Screen name="grouppage" />
      <Stack.Screen name="groupdetails" />
      <Stack.Screen name="groupcreate" />
    </Stack>
  );
}
