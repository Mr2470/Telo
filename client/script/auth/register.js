import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { Alert } from "react-native";
export default class RegisterUsr {
  constructor(username, password, con_password, emailaddr) {
    this.username = username;
    this.password = password;
    this.con_password = con_password;
    this.email = emailaddr;
  }
  async register_usr_database() {
    const data = {
      username: this.username,
      password: this.password,
      email: this.email,
    };
    if (this.con_password !== this.password) {
      Alert.alert("Passwords do not match");
      return;
    }

    try {
      const response = await fetch("http://194.48.198.64:8080/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      await AsyncStorage.setItem("userEmail", this.email);
      const result = await response.json();

      router.push("/verification");
    } catch (error) {
      Alert.alert("Registration failed", error.message);
    }
  }
}
