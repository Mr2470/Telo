import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

type UsrProps = {
  sender: string;
  content: string;
};

export default function ChatBox({ sender, content }: UsrProps) {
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

  if (sender === currentUsername) {
    return (
      <View style={styles.myContainer}>
        <Text style={styles.myMessage}>{content}</Text>
      </View>
    );
  }

  return (
    <View style={styles.otherContainer}>
      <Text style={styles.otherMessage}>{content}</Text>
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
  },

  otherContainer: {
    backgroundColor: "gray",
    alignSelf: "flex-start",
    margin: 5,
    padding: 10,
    borderRadius: 15,
  },

  myMessage: {
    color: "white",
  },

  otherMessage: {
    color: "white",
  },
});
