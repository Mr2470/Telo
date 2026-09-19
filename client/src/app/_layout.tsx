import { UsersProvider } from "@/contex/usercontex";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import React, { useEffect, useState } from "react";

export default function RootLayout() {
  const [logedIn, setlogedIn] = useState<string | null>(null);
  // useEffect(() => {
  //   const resetStorage = async () => {
  //     await AsyncStorage.clear();
  //     console.log("AsyncStorage cleared");
  //   };

  //   resetStorage();
  // }, []);
  useEffect(() => {
    const loadLoginStatus = async () => {
      try {
        const status = await AsyncStorage.getItem("logedIn");

        if (status === "1") {
          setlogedIn("1");
        } else {
          setlogedIn("0");
        }
      } catch (error) {
        console.log("Error loading logedIn:", error);
        setlogedIn("0");
      }
    };

    loadLoginStatus();
  }, []);

  if (logedIn === null) {
    return null;
  }

  return (
    <UsersProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {logedIn === "1" ? (
          <Stack.Screen name="(tabs)" />
        ) : (
          <Stack.Screen name="(auth)" />
        )}
      </Stack>
    </UsersProvider>
  );
}
