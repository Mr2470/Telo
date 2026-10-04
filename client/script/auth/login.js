import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
export default class LoginVerification {
  constructor(username, password) {
    this.username = username;
    this.password = password;
  }
  async verify() {
    const data = { username: this.username, password: this.password };
    try {
      await AsyncStorage.setItem("logedIn", "0");
      const response = await fetch("http://194.48.198.64:8080/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const text = await response.text();
      if (response.status === 200) {
        const loginData = JSON.parse(text);
        await AsyncStorage.setItem("username", this.username);
        await AsyncStorage.setItem("access_token", loginData.access_token);
        await AsyncStorage.setItem("logedIn", "1");
        router.replace("/main_page/main");
      } else {
        console.log("NOT AUTHORIZED:", response.status);
      }
    } catch (error) {
      console.log("LOGIN ERROR:", error);
    }
  }
  // async get_profile_photo(){
  //   undefined
  // }
}
