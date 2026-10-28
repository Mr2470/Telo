import { formatConversationTime } from "@/utils/datetime";
import {
  Group,
  groupPreview,
  isOwnerRole,
  roleLabel,
} from "@/utils/groups";
import { ChatMessage } from "@/utils/messages";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

/** One group in the conversation list. */
export default function GroupRow({
  group,
  lastMessage,
  role,
  onPress,
}: {
  group: Group;
  lastMessage?: ChatMessage | null;
  role?: string | null;
  onPress: () => void;
}) {
  const preview = lastMessage
    ? groupPreview(lastMessage, "Message")
    : group.description.trim() || "No messages yet";

  const senderPrefix = lastMessage
    ? `${lastMessage.sender.trim() || "Someone"}: `
    : "";

  const time = lastMessage ? formatConversationTime(lastMessage.createdAt) : "";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open group ${group.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.group, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        {group.photoUrl ? (
          <Image source={{ uri: group.photoUrl }} style={styles.iconImage} />
        ) : (
          <Text style={styles.iconText}>
            {group.name.charAt(0).toUpperCase() || "G"}
          </Text>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>
            {group.name}
          </Text>

          {role && isOwnerRole(role) ? (
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{roleLabel(role)}</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.preview} numberOfLines={1}>
          {senderPrefix}
          {preview}
        </Text>
      </View>

      <View style={styles.meta}>
        {time ? <Text style={styles.time}>{time}</Text> : null}
        <Text style={styles.arrow}>›</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    marginHorizontal: 16,
    marginVertical: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 70,
    borderRadius: 18,
    backgroundColor: "#15141B",
    borderWidth: 1,
    borderColor: "#24222D",
    flexDirection: "row",
    alignItems: "center",
  },

  pressed: {
    backgroundColor: "#1D1A27",
    transform: [{ scale: 0.985 }],
  },

  icon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#7627FF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: "#7627FF",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },

  iconImage: {
    width: "100%",
    height: "100%",
  },

  iconText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },

  info: {
    flex: 1,
    marginLeft: 13,
    marginRight: 8,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  name: {
    flexShrink: 1,
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  roleBadge: {
    marginLeft: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: "#2B1D3D",
    borderWidth: 1,
    borderColor: "#4A3068",
  },

  roleText: {
    color: "#CDA6FF",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.3,
  },

  preview: {
    marginTop: 4,
    color: "#777584",
    fontSize: 12,
  },

  meta: {
    alignItems: "flex-end",
    justifyContent: "center",
  },

  time: {
    marginBottom: 2,
    color: "#6F6C7B",
    fontSize: 11,
    fontWeight: "600",
  },

  arrow: {
    color: "#666370",
    fontSize: 26,
    fontWeight: "300",
    lineHeight: 28,
  },
});
