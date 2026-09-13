import { Ionicons } from "@expo/vector-icons";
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
        tabBarActiveTintColor: "white",
        tabBarInactiveTintColor: "black",
      }}
    >
      <Tabs.Screen
        name="main_page"
        options={{
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              color={"white"}
              size={size}
            />
          ),
          title: "Home",
        }}
      />
      <Tabs.Screen
        name="profile_page"
        options={{
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              color={"white"}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
