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
import verify from "../../../script/auth/verify";
export default function Verification() {
  const insets = useSafeAreaInsets();

  const [code, setThisCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (submitting) {
      return;
    }

    if (!code.trim()) {
      setError("Enter the code from your email.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const verification = new verify(code);
    const result = await verification.The_alpha_and_the_omega();

    setSubmitting(false);

    if (!result?.ok) {
      setError(result?.message ?? "Verification failed. Please try again.");

      return;
    }

    router.replace("/login");
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { height: 260 + insets.top, paddingTop: insets.top + 80 },
        ]}
      >
        <Image
          source={require("../../../public/logo3.png")}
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
              keyboardType="number-pad"
              value={code}
              onChangeText={(value) => {
                setThisCode(value);
                setError(null);
              }}
              editable={!submitting}
              onSubmitEditing={submit}
            />
          </View>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Verify email"
          disabled={submitting}
          style={({ pressed }) => [
            styles.button,
            submitting && styles.buttonDisabled,
            pressed && !submitting && styles.buttonPressed,
          ]}
          onPress={submit}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Verify</Text>
          )}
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
  buttonText: {
    color: "white",
    fontSize: 16,
  },

  card: {
    width: "86%",
    maxWidth: 430,
    alignSelf: "center",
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
    color: "black",
  },
  labelContainer: {
    alignItems: "center",
  },
  buttonPressed: {
    backgroundColor: "#340C92",
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  error: {
    marginTop: 12,
    color: "#B3261E",
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  button: {
    height: 48,
    backgroundColor: "#6A22FF",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 4,
    marginTop: 70,
    elevation: 5,
  },
});
