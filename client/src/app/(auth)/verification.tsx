import { router } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import verify from "../../../script/auth/verify";
export default function Verification() {
  const [code, setThisCode] = useState("");
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Image
          source={require("../../../public/ChatGPT Image Sep 13, 2026, 12_29_27 AM.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
      <View style={styles.card}>
        <View>
          <Text style={styles.title}>Verification</Text>
        </View>
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <View style={styles.labelContainer}>
              <Text style={styles.label}>
                please insert your verification code
              </Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="code"
              onChangeText={setThisCode}
            />
          </View>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
          onPress={async () => {
            const verification = new verify(code);
            verification.The_alpha_and_the_omega();
            router.push("/login");
          }}
        >
          <Text style={styles.buttonText}>Sign Up</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },

  header: {
    height: 260,
    backgroundColor: "black",
    alignItems: "center",
    paddingTop: 80,
  },

  logo: {
    width: 200,
    height: 200,
  },
  buttonText: {
    color: "white",
    fontSize: 16,
  },

  card: {
    marginHorizontal: 30,
    backgroundColor: "white",
    borderRadius: 8,
    height: 327,
    padding: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  title: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "600",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",

    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    marginTop: 100,
  },
  label: {
    fontSize: 11,
    color: "#999",
  },

  inputWrapper: {
    flex: 1,
  },

  input: {
    height: 30,
    padding: 0,
    fontSize: 14,
  },
  labelContainer: {
    alignItems: "center",
  },
  buttonPressed: {
    backgroundColor: "grey",
  },
  button: {
    height: 48,
    backgroundColor: "#407DF4",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 4,
    marginTop: 70,
    elevation: 5,
  },
});
