import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

export default class LoginVerification {
  constructor(username, password) {
    this.username = username;
    this.password = password;
  }

  async verify() {
    const data = {
      username: this.username,
      password: this.password,
    };
    await AsyncStorage.setItem("logedIn", "0");
    await AsyncStorage.setItem("username", this.username);

    console.log("before response");
    console.log(this.username);
    console.log(this.password);
    const response = await fetch("http://194.48.198.64:8080/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    const text = await response.text();
    console.log(text);
    if (response.status == "200") {
      await AsyncStorage.setItem("access_tocken", text);
      await AsyncStorage.setItem("logedIn", "1");
      router.push("/main_page/main");
    } else {
      console.log("nigga not authorized");
    }
  }
}
