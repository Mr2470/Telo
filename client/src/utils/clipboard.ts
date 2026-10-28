import * as Clipboard from "expo-clipboard";
import { Alert, Platform, ToastAndroid } from "react-native";

/**
 * Copies text and shows a short confirmation.
 *
 * Android uses its native toast so the conversation stays visible. Other
 * platforms fall back to an alert because React Native has no built-in toast.
 */
export async function copyText(
  value: string | null | undefined,
  confirmation: string,
): Promise<boolean> {
  const text = typeof value === "string" ? value : "";

  if (!text.trim()) {
    return false;
  }

  try {
    await Clipboard.setStringAsync(text);

    if (Platform.OS === "android") {
      ToastAndroid.show(confirmation, ToastAndroid.SHORT);
    } else {
      Alert.alert(confirmation);
    }

    return true;
  } catch (error) {
    console.log("CLIPBOARD ERROR:", error);

    if (Platform.OS === "android") {
      ToastAndroid.show("Couldn't copy", ToastAndroid.SHORT);
    } else {
      Alert.alert("Couldn't copy");
    }

    return false;
  }
}
