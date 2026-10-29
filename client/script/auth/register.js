import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../../src/utils/api";

export default class RegisterUsr {
  constructor(username, password, con_password, emailaddr) {
    this.username = username;
    this.password = password;
    this.con_password = con_password;
    this.email = emailaddr;
  }

  /**
   * Creates the account and remembers the email for the verification screen.
   * Returns `{ ok, message }`; the screen decides when to navigate.
   */
  async register_usr_database() {
    if (this.con_password !== this.password) {
      return { ok: false, message: "Passwords do not match." };
    }

    const data = {
      username: this.username.trim().toLowerCase(),
      password: this.password,
      email: this.email.trim().toLowerCase(),
    };

    try {
      const response = await fetch(`${API_URL}/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const text = await response.text();

      if (!response.ok) {
        let detail = "";

        try {
          detail = JSON.parse(text)?.detail ?? "";
        } catch {
          // Keep the generic message for non-JSON errors.
        }

        return {
          ok: false,
          message: detail || "Registration failed. Please try again.",
        };
      }

      await AsyncStorage.setItem("userEmail", data.email);

      return { ok: true };
    } catch (error) {
      console.log("REGISTER ERROR:", error);

      return {
        ok: false,
        message: "Couldn't reach Telo. Check your connection and try again.",
      };
    }
  }
}
