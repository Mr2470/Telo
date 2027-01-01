import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../../src/utils/api";

export default class verify {
  constructor(code) {
    this.code = code;
  }

  /**
   * Confirms the signup code. Returns `{ ok, message }` so the screen can show
   * the server's error instead of navigating away regardless of the result.
   */
  async The_alpha_and_the_omega() {
    const email = await AsyncStorage.getItem("userEmail");

    if (!email) {
      return {
        ok: false,
        message: "No email is waiting for verification. Sign up again.",
      };
    }

    try {
      const response = await fetch(`${API_URL}/verify-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, code: this.code.trim() }),
      });

      const text = await response.text();

      if (!response.ok) {
        let detail = "";

        try {
          detail = JSON.parse(text)?.detail ?? "";
        } catch {
          // Keep a friendly fallback for non-JSON errors.
        }

        return {
          ok: false,
          message: detail || "That code is incorrect or has expired.",
        };
      }

      return { ok: true };
    } catch (error) {
      console.log("VERIFY ERROR:", error);

      return {
        ok: false,
        message: "Couldn't reach Telo. Check your connection and try again.",
      };
    }
  }
}
