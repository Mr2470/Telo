import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Single source of truth for the Telo backend base URL.
 * Kept in one place so screens never hardcode the host.
 */
export const API_URL = "http://194.48.198.64:8080";

/** Reads the bearer token stored by the login flow. */
export async function getAccessToken(): Promise<string | null> {
  try {
    const token = await AsyncStorage.getItem("access_token");

    return token && token.trim() !== "" ? token : null;
  } catch (error) {
    console.log("ERROR READING ACCESS TOKEN:", error);

    return null;
  }
}

export function jsonHeaders(token: string | null): Record<string, string> {
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/** Error carrying the HTTP status so screens can map it to a friendly message. */
export class ApiError extends Error {
  status: number;

  constructor(status: number) {
    super(`HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
  }
}
