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
import LoginVerification from "../../../script/auth/login";
export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Image
          source={require("../../../public/logo3.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Login</Text>
        <Text style={styles.subtitle}>Please login to your Account</Text>
        <View style={styles.inputContainer}>
          <View style={styles.inputTextContainer}>
            <Text style={styles.label}>Username</Text>

            <TextInput
              style={styles.input_usr}
              placeholder="username"
              value={username}
              onChangeText={setUsername}
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <View style={styles.inputTextContainer}>
            <Text style={styles.label}>Password</Text>

            <TextInput
              style={styles.input_pass}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>
        </View>

        <Pressable onPress={() => router.push("/forgot-password")}>
          <Text style={styles.forgot}>Forgot Password?</Text>
        </Pressable>
        <View style={styles.glow}>
          <Pressable
            style={({ pressed }) => [
              styles.loginButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={async () => {
              const person = new LoginVerification(username, password);
              await person.verify();
            }}
          >
            <Text style={styles.loginButtonText}>Log In</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.registerContainer}>
        <Text style={{ color: "#d9d8d6" }}>Not a member yet? </Text>

        <Pressable
          onPress={() => {
            router.push("/singup");
          }}
        >
          <Text style={styles.register}>Register</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0C0B0F",
  },

  header: {
    height: 260,
    backgroundColor: "#0C0B0F",
    alignItems: "center",
    paddingTop: 30,
  },

  logo: {
    width: 200,
    height: 200,
  },

  card: {
    marginHorizontal: 35,
    // marginTop: 0,
    backgroundColor: "white",
    borderRadius: 8,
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

  subtitle: {
    textAlign: "center",
    fontSize: 12,
    marginTop: 4,
    marginBottom: 25,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",

    borderBottomWidth: 1,
    borderBottomColor: "black",

    marginBottom: 18,
  },

  inputTextContainer: {
    flex: 1,
  },

  label: {
    fontSize: 12,
    color: "#999",
  },

  input_usr: {
    height: 30,
    padding: 0,
    fontSize: 14,
  },
  input_pass: {
    height: 30,
    padding: 0,
    fontSize: 14,
  },

  forgot: {
    textAlign: "right",
    fontSize: 11,
    color: "#243f78",
    textDecorationLine: "underline",
    marginBottom: 30,
  },
  glow: {
    borderRadius: 14,
    shadowColor: "#CD84EA",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 12,
  },

  loginButton: {
    backgroundColor: "#6A22FF",
    height: 48,

    justifyContent: "center",
    alignItems: "center",

    borderRadius: 3,
    shadowColor: "#CD84EA",
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 10,
  },

  loginButtonText: {
    color: "white",
    fontSize: 16,
  },

  registerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },

  register: {
    color: "#340C92",
    fontWeight: "500",
  },
  buttonPressed: {
    backgroundColor: "#340C92",
  },
});
