import { router } from "expo-router";
import React, { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import LoginVerification from "../../../script/auth/login";
export default function LoginScreen() {
  const insets = useSafeAreaInsets();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const login = async () => {
    if (submitting) {
      return;
    }

    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const person = new LoginVerification(username, password);
    const result = await person.verify();

    setSubmitting(false);

    if (!result?.ok) {
      setError(result?.message ?? "Login failed. Please try again.");
    }
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { height: 260 + insets.top, paddingTop: insets.top + 30 },
        ]}
      >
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
              placeholderTextColor="#8A8A8A"
              value={username}
              onChangeText={(value) => {
                setUsername(value);
                setError(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!submitting}
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <View style={styles.inputTextContainer}>
            <Text style={styles.label}>Password</Text>

            <TextInput
              style={styles.input_pass}
              placeholder="Password"
              placeholderTextColor="#8A8A8A"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError(null);
              }}
              secureTextEntry
              autoCapitalize="none"
              editable={!submitting}
              onSubmitEditing={login}
            />
          </View>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.glow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log in"
            disabled={submitting}
            style={({ pressed }) => [
              styles.loginButton,
              submitting && styles.loginButtonDisabled,
              pressed && !submitting && styles.buttonPressed,
            ]}
            onPress={login}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.loginButtonText}>Log In</Text>
            )}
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
    width: "86%",
    maxWidth: 420,
    alignSelf: "center",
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
    // Android's system theme can supply a light default text colour, which is
    // unreadable on this white card. Keep entered text explicit.
    color: "#111111",
  },
  input_pass: {
    height: 30,
    padding: 0,
    fontSize: 14,
    color: "#111111",
  },

  error: {
    marginBottom: 16,
    color: "#B3261E",
    fontSize: 13,
    lineHeight: 18,
  },

  loginButtonDisabled: {
    opacity: 0.65,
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
