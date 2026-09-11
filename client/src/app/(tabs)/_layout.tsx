import { Tabs } from "expo-router";
import React from "react";
export default function AuthLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#9c9e9d",
        },
      }}
    >
      <Tabs.Screen name="main" />
      <Tabs.Screen name="settings" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
