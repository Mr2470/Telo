import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

type ChatBoxProps = {
  sender: string;
  content: string;
};

export default function ChatBox({ sender, content }: ChatBoxProps) {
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

  return (
    <View style={[styles.messageRow, isMine ? styles.myRow : styles.otherRow]}>
      <View
        style={[
          styles.messageContainer,
          isMine ? styles.myContainer : styles.otherContainer,
        ]}
      >
        <Text
          style={[
            styles.message,
            isMine ? styles.myMessage : styles.otherMessage,
          ]}
        >
          {content}
        </Text>
      </View>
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
    paddingVertical: 11,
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
});
