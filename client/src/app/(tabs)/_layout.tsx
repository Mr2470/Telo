import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function tabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        // Floating navbar
        tabBarStyle: styles.tabBar,

        tabBarShowLabel: false,

        tabBarActiveTintColor: "#FFFFFF",
        tabBarInactiveTintColor: "#85838F",

        tabBarItemStyle: {
          flex: 1,
          height: 52,
        },
      }}
    >
      <Tabs.Screen
        name="main_page"
        options={{
          title: "Home",

          tabBarIcon: ({ size, focused }) => (
            <View style={[styles.iconContainer, focused && styles.activeIcon]}>
              <Ionicons
                name={focused ? "home" : "home-outline"}
                color={focused ? "#FFFFFF" : "#85838F"}
                size={23}
              />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="profile_page"
        options={{
          title: "Profile",

          tabBarIcon: ({ size, focused }) => (
            <View style={[styles.iconContainer, focused && styles.activeIcon]}>
              <Ionicons
                name={focused ? "person" : "person-outline"}
                color={focused ? "#FFFFFF" : "#85838F"}
                size={23}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: "absolute",
    left: "40%",
    right: "30%",
    marginHorizontal: 50,
    bottom: 22,

    height: 68,

    backgroundColor: "#292832",

    borderRadius: 30,

    borderWidth: 1,
    borderColor: "#3B3945",

    borderTopWidth: 1,

    paddingHorizontal: 5,
    paddingVertical: 4,

    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.45,
    shadowRadius: 12,

    elevation: 12,
  },

  iconContainer: {
    width: 48,
    height: 48,
    position: "absolute",
    top: 4,
    borderRadius: 24,

    alignItems: "center",
    justifyContent: "center",
  },

  activeIcon: {
    backgroundColor: "#7627FF",

    shadowColor: "#7627FF",
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.45,
    shadowRadius: 8,

    elevation: 6,
  },
});
