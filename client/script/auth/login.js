import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { API_URL } from "../../src/utils/api";

export default class LoginVerification {
  constructor(username, password) {
    this.username = username;
    this.password = password;
  }

  /**
   * Signs in and stores the session. Returns `{ ok, message }` so the screen can
   * show a real error message instead of silently failing (Alert is a no-op on
   * the web build).
   */
  async verify() {
    const data = {
      username: this.username.trim().toLowerCase(),
      password: this.password,
    };

    try {
      await AsyncStorage.setItem("logedIn", "0");

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const text = await response.text();

      if (!response.ok) {
        if (response.status === 403) {
          return {
            ok: false,
            message: "Verify your email before logging in.",
          };
        }

        if (response.status === 401) {
          return {
            ok: false,
            message: "Incorrect username or password.",
          };
        }

        return {
          ok: false,
          message: "Login failed. Please try again.",
        };
      }

      let loginData;

      try {
        loginData = JSON.parse(text);
      } catch {
        return { ok: false, message: "The server sent an invalid response." };
      }

      if (!loginData?.access_token) {
        return { ok: false, message: "The server did not return a session." };
      }

      await AsyncStorage.setItem("username", data.username);
      await AsyncStorage.setItem("access_token", loginData.access_token);
      await AsyncStorage.setItem("logedIn", "1");

      router.replace("/main_page/main");

      return { ok: true };
    } catch (error) {
      console.log("LOGIN ERROR:", error);

      return {
        ok: false,
        message: "Couldn't reach Telo. Check your connection and try again.",
      };
    }
  }
}
