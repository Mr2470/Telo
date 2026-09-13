import { Stack } from "expo-router";
import React from "react";
export default function ProfileLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* <Stack.Screen name="(auth)" /> */}
      <Stack.Screen name="profile_page" />
    </Stack>
  );
}
