import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Single source of truth for the Telo backend base URL.
 * Kept in one place so screens never hardcode the host.
 *
 * `EXPO_PUBLIC_API_URL` lets a deployment (or a local test server) point the
 * client at another origin without editing source files.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "http://194.48.198.64:8080"
).replace(/\/+$/, "");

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
  /** The backend's `detail` field, when it sent a JSON error body. */
  detail: string | null;

  constructor(status: number, detail: string | null = null) {
    super(`HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

/** Builds an ApiError from a failed response, preserving `detail` when present. */
export async function apiErrorFromResponse(
  response: Response,
): Promise<ApiError> {
  let detail: string | null = null;

  try {
    const body = await response.text();

    if (body) {
      try {
        const parsed = JSON.parse(body);

        if (parsed && typeof parsed.detail === "string") {
          detail = parsed.detail;
        }
      } catch {
        // Non-JSON error bodies (FastAPI's 500 page, a proxy error) are not
        // shown to the user; the status is enough to pick a friendly message.
      }
    }
  } catch {
    // The body could not be read; keep the status only.
  }

  return new ApiError(response.status, detail);
}
