import ChatBox from "@/components/chatboxes";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import Messages from "../../../../script/main/messages";
export default function chatpage() {
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState<any[]>([]);

  const { username, profile_photo } = useLocalSearchParams<{
    username: string;
    profile_photo: string;
  }>();
  useEffect(() => {
    const messagesInstance = new Messages();

    const loadMessages = async () => {
      try {
        const result = await messagesInstance.get_usr_msg(username);

        if (result) {
          setMessages(result);
        }
      } catch (error) {
        console.error("Error loading messages:", error);
      }
    };

    loadMessages();

    const interval = setInterval(loadMessages, 3000);

    return () => clearInterval(interval);
  }, [username]);
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "android" ? "padding" : "height"}
    >
      <View style={styles.chatContainer}>
        {messages.map((message) => (
          <ChatBox key={message[1]} sender={message[5]} content={message[2]} />
        ))}

        <View style={styles.sendbar}>
          <TextInput
            style={styles.input}
            placeholder="Write a message..."
            placeholderTextColor="#626572"
            value={search}
            onChangeText={setSearch}
          />

          <Pressable
            onPress={() => {
              const messagesInstance = new Messages();
              messagesInstance.send_msg(username, search);
              console.log(`messages ${messages} was sent to ${username}`);
            }}
            style={styles.sendButton}
          >
            <Ionicons name="send-outline" size={20} color="white" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },

  header: {},

  chatContainer: {
    height: "100%",
    width: "100%",
    backgroundColor: "blue",
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },

  sendbar: {
    height: 50,
    width: "90%",
    backgroundColor: "#292932",
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 18,
    paddingRight: 8,
    marginBottom: 10,
  },

  input: {
    flex: 1,
    color: "white",
    fontSize: 16,
  },

  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },

  label: {
    color: "white",
  },
});
