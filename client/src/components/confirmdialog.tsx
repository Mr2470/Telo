import React from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

/**
 * Cross-platform confirmation dialog.
 *
 * `Alert.alert` with buttons does nothing on the web build (react-native-web
 * ships a no-op Alert), so destructive actions use this modal on every
 * platform instead.
 */
export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!busy) {
          onCancel();
        }
      }}
    >
      <View style={styles.backdrop}>
        <View style={styles.panel}>
          <Text style={styles.title}>{title}</Text>

          {message ? <Text style={styles.message}>{message}</Text> : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={confirmLabel}
            disabled={busy}
            style={({ pressed }) => [
              styles.confirmButton,
              destructive && styles.destructiveButton,
              busy && styles.disabled,
              pressed && !busy && styles.pressed,
            ]}
            onPress={onConfirm}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={cancelLabel}
            disabled={busy}
            style={({ pressed }) => [
              styles.cancelButton,
              pressed && !busy && styles.cancelPressed,
            ]}
            onPress={onCancel}
          >
            <Text style={styles.cancelText}>{cancelLabel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    paddingHorizontal: 26,
    backgroundColor: "rgba(0, 0, 0, 0.74)",
    alignItems: "center",
    justifyContent: "center",
  },

  panel: {
    width: "100%",
    maxWidth: 420,
    padding: 22,
    backgroundColor: "#1B1A22",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#34313F",
  },

  title: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
  },

  message: {
    marginTop: 10,
    color: "#A7A5B0",
    fontSize: 14,
    lineHeight: 21,
  },

  error: {
    marginTop: 10,
    color: "#FF9A9A",
    fontSize: 13,
    lineHeight: 19,
  },

  confirmButton: {
    minHeight: 50,
    marginTop: 20,
    borderRadius: 14,
    backgroundColor: "#7627FF",
    alignItems: "center",
    justifyContent: "center",
  },

  destructiveButton: {
    backgroundColor: "#B92F3A",
  },

  pressed: {
    opacity: 0.82,
  },

  disabled: {
    opacity: 0.6,
  },

  confirmText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  cancelButton: {
    minHeight: 46,
    marginTop: 6,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelPressed: {
    backgroundColor: "#24232B",
  },

  cancelText: {
    color: "#A7A4B1",
    fontSize: 15,
    fontWeight: "600",
  },
});
