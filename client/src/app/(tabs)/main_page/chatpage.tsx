import ChatBox from "@/components/chatboxes";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import Messages from "../../../../script/main/messages";
import { useUsers } from "../../../contex/usercontex";

export default function chatpage() {
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState<any[]>([]);

  const scrollViewRef = useRef<ScrollView>(null);

  const { username } = useLocalSearchParams<{
    username: string;
  }>();

  const { restoreUser } = useUsers();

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

  useEffect(() => {
    if (messages.length === 0) return;

    const timer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({
        animated: false,
      });
    }, 100);

    return () => clearTimeout(timer);
  }, [messages]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "android" ? "padding" : "height"}
    >
      <View style={styles.chatContainer}>
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
        >
          {messages.map((message) => (
            <ChatBox
              key={message[1]}
              sender={message[5]}
              content={message[2]}
            />
          ))}
        </ScrollView>

        <View style={styles.sendbar}>
          <TextInput
            style={styles.input}
            placeholder="Write a message..."
            placeholderTextColor="#626572"
            value={search}
            onChangeText={setSearch}
          />

          <Pressable
            style={styles.sendButton}
            onPress={async () => {
              if (!search.trim()) return;

              try {
                const messagesInstance = new Messages();

                await messagesInstance.send_msg(username, search);

                await restoreUser(username);

                setSearch("");
              } catch (error) {
                console.error("Error sending message:", error);
              }
            }}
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

  chatContainer: {
    flex: 1,
    width: "100%",
  },

  messagesContainer: {
    flex: 1,
    width: "100%",
  },

  messagesContent: {
    paddingTop: 10,
    paddingBottom: 10,
    alignItems: "center",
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
    alignSelf: "center",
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
});
