import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export type ReplyQuoteProps = {
  senderName: string;
  preview: string;
  isMine: boolean;
  available: boolean;
  onPress?: () => void;
};

/**
 * Quoted message shown inside a bubble when the message references another one.
 * When the referenced message is not part of the loaded conversation the quote
 * is still rendered, but as an "unavailable" note instead of a tappable preview.
 */
export default function ReplyQuote({
  senderName,
  preview,
  isMine,
  available,
  onPress,
}: ReplyQuoteProps) {
  const body = (
    <View style={[styles.container, isMine ? styles.mine : styles.other]}>
      <View
        style={[styles.accent, isMine ? styles.accentMine : styles.accentOther]}
      />

      <View style={styles.body}>
        <Text
          style={[
            styles.sender,
            isMine ? styles.senderMine : styles.senderOther,
          ]}
          numberOfLines={1}
        >
          {senderName}
        </Text>

        <Text
          style={[
            styles.preview,
            isMine ? styles.previewMine : styles.previewOther,
            !available && styles.previewUnavailable,
          ]}
          numberOfLines={2}
        >
          {available ? preview : "Original message unavailable"}
        </Text>
      </View>
    </View>
  );

  if (!available || !onPress) {
    return body;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Reply to ${senderName}`}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    marginBottom: 8,
    borderRadius: 10,
    overflow: "hidden",
  },

  mine: {
    backgroundColor: "rgba(255,255,255,0.14)",
  },

  other: {
    backgroundColor: "rgba(255,255,255,0.07)",
  },

  pressed: {
    opacity: 0.75,
  },

  accent: {
    width: 3,
  },

  accentMine: {
    backgroundColor: "#F0C6FF",
  },

  accentOther: {
    backgroundColor: "#A66CFF",
  },

  body: {
    flex: 1,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },

  sender: {
    fontSize: 12,
    fontWeight: "700",
  },

  senderMine: {
    color: "#F6DFFF",
  },

  senderOther: {
    color: "#C9A4FF",
  },

  preview: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
  },

  previewMine: {
    color: "rgba(255,255,255,0.88)",
  },

  previewOther: {
    color: "#A7A5B0",
  },

  previewUnavailable: {
    fontStyle: "italic",
  },
});
