import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

/**
 * Reply bar above the composer. Visually distinct from the input pill: a
 * compact card with a violet accent, the original sender and a short preview.
 */
export default function ReplyPreview({
  senderName,
  preview,
  onCancel,
}: {
  senderName: string;
  preview: string;
  onCancel: () => void;
}) {
  return (
    <View style={styles.container}>
      <View style={styles.accent} />

      <View style={styles.body}>
        <Text style={styles.sender} numberOfLines={1}>
          Replying to {senderName}
        </Text>

        <Text style={styles.preview} numberOfLines={1}>
          {preview}
        </Text>
      </View>

      <Pressable
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel="Cancel reply"
        hitSlop={8}
        style={({ pressed }) => [styles.cancel, pressed && styles.cancelPressed]}
      >
        <Ionicons name="close" size={18} color="#C9C6D4" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    width: "92%",
    marginBottom: 8,
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: "#1B1A22",
    borderWidth: 1,
    borderColor: "#34313F",
    borderRadius: 18,
  },

  accent: {
    width: 3,
    alignSelf: "stretch",
    borderRadius: 2,
    backgroundColor: "#CD84EA",
  },

  body: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
  },

  sender: {
    color: "#CD84EA",
    fontSize: 12,
    fontWeight: "700",
  },

  preview: {
    marginTop: 2,
    color: "#A7A5B0",
    fontSize: 13,
  },

  cancel: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#292932",
  },

  cancelPressed: {
    backgroundColor: "#3B3945",
  },
});
