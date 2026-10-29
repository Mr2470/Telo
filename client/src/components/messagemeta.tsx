import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatMessageTime } from "@/utils/datetime";

/**
 * Creation time of a message, rendered from the backend's `created_at` field.
 * Renders nothing when the timestamp is missing or unparseable.
 */
export function MessageTimestamp({
  createdAt,
  isMine,
}: {
  createdAt?: string | null;
  isMine: boolean;
}) {
  const label = formatMessageTime(createdAt);

  if (!label) {
    return null;
  }

  return (
    <Text style={[styles.time, isMine ? styles.timeMine : styles.timeOther]}>
      {label}
    </Text>
  );
}

/**
 * Delivery indicator for outgoing messages.
 *
 * The backend stores a single `seen_at` timestamp per message, set by
 * `POST /messages/seen`. A message that exists on the server is at least sent;
 * the double check is only shown once the server reports `seen_at`.
 */
export function MessageStatusIndicator({
  seenAt,
  isMine,
  seenSupported = true,
}: {
  seenAt?: string | null;
  isMine: boolean;
  /** When false, only the "sent" check is shown (no attributable readers). */
  seenSupported?: boolean;
}) {
  if (!isMine) {
    return null;
  }

  const seen = seenSupported && Boolean(seenAt);

  return (
    <View style={styles.statusContainer}>
      <Ionicons
        name={seen ? "checkmark-done" : "checkmark"}
        size={15}
        color={seen ? "#F5E1FF" : "rgba(255,255,255,0.6)"}
        accessibilityLabel={seen ? "Seen" : "Sent"}
      />
    </View>
  );
}

/** Small dot separating the timestamp from the delivery indicator. */
export function MessageMetaSeparator({ visible }: { visible: boolean }) {
  if (!visible) {
    return null;
  }

  return <Text style={styles.separator}>·</Text>;
}

const styles = StyleSheet.create({
  time: {
    fontSize: 11,
    fontWeight: "500",
  },

  timeMine: {
    color: "rgba(255,255,255,0.75)",
  },

  timeOther: {
    color: "#8B8A99",
  },

  statusContainer: {
    marginLeft: 4,
  },

  separator: {
    marginHorizontal: 4,
    color: "rgba(255,255,255,0.5)",
    fontSize: 11,
  },
});
