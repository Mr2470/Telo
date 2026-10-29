import { UsersProvider } from "@/contex/usercontex";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, Tabs, usePathname } from "expo-router";
import React, { useEffect } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabsLayout() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  // Direct links (especially on the web) should not render the app shell
  // without a stored session. The root index does the same check on launch.
  useEffect(() => {
    let active = true;

    AsyncStorage.getItem("access_token")
      .then((token) => {
        if (active && !token) {
          router.replace("/login");
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const isChatPage = pathname.includes("/chatpage");
  const isGroupPage = pathname.includes("/group");
  const isUserProfilePage = pathname.includes("/userprofile");

  return (
    <UsersProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle:
            isChatPage || isGroupPage || isUserProfilePage
              ? styles.hiddenTabBar
              : [styles.tabBar, { bottom: 22 + insets.bottom }],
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
            tabBarIcon: ({ focused }) => (
              <View
                style={[styles.iconContainer, focused && styles.activeIcon]}
              >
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

            tabBarIcon: ({ focused }) => (
              <View
                style={[styles.iconContainer, focused && styles.activeIcon]}
              >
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
    </UsersProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: "absolute",

    ...(Platform.OS === "web"
      ? {
          left: "50%",
          width: 180,
          transform: [{ translateX: -90 }],
        }
      : {
          left: 0,
          right: 0,
          marginHorizontal: 90,
        }),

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

  hiddenTabBar: {
    display: "none",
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
