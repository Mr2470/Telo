import AsyncStorage from "@react-native-async-storage/async-storage";
import { Redirect } from "expo-router";
import React, { useEffect, useState } from "react";
import { View } from "react-native";

export default function Index() {
  const [logedIn, setlogedIn] = useState<string | null>(null);
  // useEffect(() => {
  //   const clearStorage = async () => {
  //     await AsyncStorage.clear();
  //     console.log("STORAGE CLEARED");
  //   };

  //   clearStorage();
  // }, []);
  useEffect(() => {
    const loadLoginStatus = async () => {
      try {
        const status = await AsyncStorage.getItem("logedIn");

        console.log("LOGIN STATUS:", status);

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
    return <View />;
  }

  if (logedIn === "1") {
    return <Redirect href="/(tabs)/main_page/main" />;
  }

  return <Redirect href="/(auth)/login" />;
}
