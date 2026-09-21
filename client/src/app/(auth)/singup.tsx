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
import register_usr from "../../../script/auth/register";
export default function Signup() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [emailaddr, setEmail] = useState("");
  const [con_password, set_con_password] = useState("");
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
        <Text style={styles.title}>Sign Up</Text>
        <Text style={styles.subtitle}>Create your account</Text>
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              placeholder="Username"
              onChangeText={setUsername}
            />
          </View>
        </View>
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="example@email.com"
              keyboardType="email-address"
              onChangeText={setEmail}
            />
          </View>
        </View>
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Password"
              // secureTextEntry
              onChangeText={setPassword}
            />
          </View>
        </View>
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Confirm Password</Text>
            <TextInput
              onChangeText={set_con_password}
              style={styles.input}
              placeholder="Confirm password"
              // secureTextEntry
            />
          </View>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
          onPress={async () => {
            const new_usr = new register_usr(
              username,
              password,
              con_password,
              emailaddr,
            );

            await new_usr.register_usr_database();

            router.push("/verification");
          }}
        >
          <Text style={styles.buttonText}>Sign Up</Text>
        </Pressable>
      </View>
      <View style={styles.loginContainer}>
        <Text style={{ color: "#d9d8d6" }}>Already have an account? </Text>
        <Pressable onPress={() => router.push("/login")}>
          <Text style={styles.login}>Login</Text>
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
    paddingTop: 80,
  },

  logo: {
    width: 200,
    height: 200,
  },

  card: {
    // margin left margin right
    marginHorizontal: 30,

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
    color: "#777",
    marginTop: 5,
    marginBottom: 20,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",

    borderBottomWidth: 1,
    borderBottomColor: "#ddd",

    marginBottom: 15,
  },

  inputWrapper: {
    flex: 1,
  },

  label: {
    fontSize: 11,
    color: "#999",
  },

  input: {
    height: 30,
    padding: 0,
    fontSize: 14,
  },
  glow: {
    borderRadius: 14,
    shadowColor: "#CD84EA",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 12,
  },
  button: {
    height: 48,
    backgroundColor: "#6A22FF",

    justifyContent: "center",
    alignItems: "center",

    borderRadius: 4,

    marginTop: 10,

    elevation: 3,
  },

  buttonText: {
    color: "white",
    fontSize: 16,
  },

  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",

    marginTop: 20,
  },

  login: {
    color: "#340C92",
    fontWeight: "500",
  },
  buttonPressed: {
    backgroundColor: "#340C92",
  },
});
