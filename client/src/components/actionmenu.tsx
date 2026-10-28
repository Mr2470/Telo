import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

export type ActionMenuItem = {
  label: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  destructive?: boolean;
};

/**
 * Centered action sheet, styled like the dialogs already used elsewhere in the
 * app. Only actions backed by real behaviour should be listed here.
 */
export default function ActionMenu({
  visible,
  title,
  subtitle,
  items,
  onClose,
}: {
  visible: boolean;
  title?: string;
  subtitle?: string;
  items: ActionMenuItem[];
  onClose: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={() => {}}>
          <View style={styles.handle} />

          {title ? (
            <Text style={styles.title} numberOfLines={2}>
              {title}
            </Text>
          ) : null}

          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={3}>
              {subtitle}
            </Text>
          ) : null}

          {items.map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={({ pressed }) => [
                styles.item,
                pressed && styles.itemPressed,
              ]}
              onPress={item.onPress}
            >
              {item.icon ? (
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={item.destructive ? "#FF5C5C" : "#A66CFF"}
                />
              ) : null}

              <Text
                style={[styles.itemLabel, item.destructive && styles.destructive]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={({ pressed }) => [
              styles.cancelButton,
              pressed && styles.itemPressed,
            ]}
            onPress={onClose}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    paddingHorizontal: 24,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },

  panel: {
    width: "100%",
    padding: 22,
    paddingTop: 14,
    backgroundColor: "#1B1A22",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#34313F",
  },

  handle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    marginBottom: 20,
    borderRadius: 3,
    backgroundColor: "#4A4755",
  },

  title: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },

  subtitle: {
    marginTop: 5,
    marginBottom: 18,
    color: "#9997A3",
    fontSize: 13,
    lineHeight: 19,
  },

  item: {
    minHeight: 54,
    marginTop: 6,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: "#232129",
  },

  itemPressed: {
    backgroundColor: "#2E2B37",
  },

  itemLabel: {
    marginLeft: 12,
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },

  destructive: {
    color: "#FF5C5C",
  },

  cancelButton: {
    marginTop: 10,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
  },

  cancelText: {
    color: "#A7A4B1",
    fontSize: 15,
    fontWeight: "600",
  },
});
