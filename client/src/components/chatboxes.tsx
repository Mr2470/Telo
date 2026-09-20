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
    <View style={isMine ? styles.myContainer : styles.otherContainer}>
      <Text style={isMine ? styles.myMessage : styles.otherMessage}>
        {content}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  myContainer: {
    backgroundColor: "purple",
    alignSelf: "flex-end",
    margin: 5,
    padding: 10,
    borderRadius: 15,
    maxWidth: "80%",
  },

  otherContainer: {
    backgroundColor: "gray",
    alignSelf: "flex-start",
    margin: 5,
    padding: 10,
    borderRadius: 15,
    maxWidth: "80%",
  },

  myMessage: {
    color: "white",
  },

  otherMessage: {
    color: "white",
  },
});
