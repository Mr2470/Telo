import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { Alert } from "react-native";
export default class verify {
  constructor(code) {
    this.code = code;
    console.log("arta is very cool");
  }
  async The_alpha_and_the_omega() {
    this.email = await AsyncStorage.getItem("userEmail");

    const data = {
      email: this.email,
      code: this.code,
    };

    const response = await fetch("http://194.48.198.64:8080/verify-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const text = await response.text();

    console.log("RESPONSE BODY:", text);

    if (response.status === 200) {
      router.push("/login");
    } else {
      Alert.alert(
        "verfication is either expired or not correct please contact support ",
      );
    }
  }
}
