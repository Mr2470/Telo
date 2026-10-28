import {
  MessageMetaSeparator,
  MessageStatusIndicator,
  MessageTimestamp,
} from "@/components/messagemeta";
import ReplyQuote from "@/components/replyquote";
import { formatMessageTime } from "@/utils/datetime";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export type ChatReplyQuote = {
  senderName: string;
  preview: string;
  available: boolean;
  onPress?: () => void;
};

type ChatBoxProps = {
  sender: string;
  content: string;
  /** Backend `created_at` of the message. */
  createdAt?: string | null;
  /** Backend `seen_at`; only meaningful for outgoing messages. */
  seenAt?: string | null;
  /** Set when the message references another message (`reply_to`). */
  reply?: ChatReplyQuote | null;
  /** Opens the message action menu. */
  onLongPress?: () => void;
  /** Briefly emphasises the bubble, e.g. after jumping from a reply quote. */
  highlighted?: boolean;
};

export default function ChatBox({
  sender,
  content,
  createdAt,
  seenAt,
  reply,
  onLongPress,
  highlighted,
}: ChatBoxProps) {
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);

  useEffect(() => {
    const loadUsername = async () => {
      try {
        const username = await AsyncStorage.getItem("username");

        if (username) {
          setCurrentUsername(username);
        }
      } catch (error) {
        console.log("Error loading username:", error);
      }
    };

    loadUsername();
  }, []);

  const isMine =
    sender?.trim().toLowerCase() === currentUsername?.trim().toLowerCase();

  const hasTimestamp = Boolean(formatMessageTime(createdAt));

  return (
    <View style={[styles.messageRow, isMine ? styles.myRow : styles.otherRow]}>
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={300}
        disabled={!onLongPress}
        style={({ pressed }) => [
          styles.messageContainer,
          isMine ? styles.myContainer : styles.otherContainer,
          highlighted && styles.highlighted,
          pressed && onLongPress && styles.pressed,
        ]}
      >
        {reply ? (
          <ReplyQuote
            senderName={reply.senderName}
            preview={reply.preview}
            isMine={isMine}
            available={reply.available}
            onPress={reply.available ? reply.onPress : undefined}
          />
        ) : null}

        <Text
          style={[
            styles.message,
            isMine ? styles.myMessage : styles.otherMessage,
          ]}
        >
          {content}
        </Text>

        <View style={[styles.metaRow, isMine ? styles.metaMine : styles.metaOther]}>
          <MessageTimestamp createdAt={createdAt} isMine={isMine} />

          {/* The dot only makes sense when a delivery indicator follows it. */}
          <MessageMetaSeparator visible={hasTimestamp && isMine} />

          <MessageStatusIndicator seenAt={seenAt} isMine={isMine} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  messageRow: {
    width: "100%",
    marginVertical: 4,
  },

  myRow: {
    alignItems: "flex-end",
  },

  otherRow: {
    alignItems: "flex-start",
  },

  messageContainer: {
    maxWidth: "78%",
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 8,
    borderRadius: 19,
  },

  myContainer: {
    backgroundColor: "#8E00A8",
    borderBottomRightRadius: 5,

    shadowColor: "#CD84EA",
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.35,
    shadowRadius: 7,
    elevation: 4,
  },

  otherContainer: {
    backgroundColor: "#292932",
    borderBottomLeftRadius: 5,
  },

  highlighted: {
    borderWidth: 1,
    borderColor: "#F0C6FF",
  },

  pressed: {
    opacity: 0.85,
  },

  message: {
    fontSize: 16,
    lineHeight: 22,
  },

  myMessage: {
    color: "white",
  },

  otherMessage: {
    color: "#F0F0F2",
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 3,
  },

  metaMine: {
    justifyContent: "flex-end",
  },

  metaOther: {
    justifyContent: "flex-start",
  },
});
