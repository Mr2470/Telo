import { Ionicons } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function BottomNav() {
  const pathname = usePathname();

  const isHome = pathname === "/main_page" || pathname === "/";

  const isProfile = pathname.includes("profile");

  const isSearch = pathname.includes("search");

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        {/* HOME */}
        <Pressable
          style={[styles.navButton, isHome && styles.activeButton]}
          onPress={() => router.replace("/main_page")}
        >
          <Ionicons
            name={isHome ? "home" : "home-outline"}
            size={22}
            color={isHome ? "#FFFFFF" : "#85838F"}
          />
        </Pressable>

        {/* SEARCH */}
        <Pressable
          style={[styles.navButton, isSearch && styles.activeButton]}
          onPress={() => router.push("/main_page/search")}
        >
          <Ionicons
            name={isSearch ? "search" : "search-outline"}
            size={22}
            color={isSearch ? "#FFFFFF" : "#85838F"}
          />
        </Pressable>

        {/* MESSAGES */}
        <Pressable
          style={styles.navButton}
          onPress={() => router.push("/main_page")}
        >
          <Ionicons name="chatbubble-outline" size={22} color="#85838F" />
        </Pressable>

        {/* PROFILE */}
        <Pressable
          style={[styles.navButton, isProfile && styles.activeButton]}
          onPress={() => router.push("/main_page/profile")}
        >
          <Ionicons
            name={isProfile ? "person" : "person-outline"}
            size={22}
            color={isProfile ? "#FFFFFF" : "#85838F"}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 22,
    left: 0,
    right: 0,

    alignItems: "center",

    zIndex: 100,
  },

  navbar: {
    height: 58,

    minWidth: 230,

    paddingHorizontal: 7,

    backgroundColor: "#292832",

    borderRadius: 30,

    borderWidth: 1,
    borderColor: "#3B3945",

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 7,
    },
    shadowOpacity: 0.4,
    shadowRadius: 12,

    elevation: 12,
  },

  navButton: {
    width: 48,
    height: 48,

    borderRadius: 24,

    alignItems: "center",
    justifyContent: "center",
  },

  activeButton: {
    backgroundColor: "#7627FF",

    shadowColor: "#7627FF",
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.5,
    shadowRadius: 8,

    elevation: 6,
  },
});
