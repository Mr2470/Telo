import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

/**
 * Clears the stored session and returns to the login screen.
 * Keeps the exact behaviour the profile screen already relied on.
 */
export async function logOut() {
  await AsyncStorage.removeItem("access_token");
  await AsyncStorage.removeItem("username");
  await AsyncStorage.setItem("logedIn", "0");

  router.replace("/login");
}

/** Reads the signed-in username stored at login time. */
export async function getStoredUsername() {
  try {
    const stored = await AsyncStorage.getItem("username");

    return stored && stored.trim() !== "" ? stored.trim().toLowerCase() : null;
  } catch (error) {
    console.log("ERROR READING STORED USERNAME:", error);

    return null;
  }
}
