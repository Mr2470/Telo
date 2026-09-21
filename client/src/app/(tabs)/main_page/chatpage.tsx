import ChatBox from "@/components/chatboxes";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Messages from "../../../../script/main/messages";
import { useUsers } from "../../../contex/usercontex";

const API_URL = "http://194.48.198.64:8080";

export default function ChatPage() {
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState<any[]>([]);

  const scrollViewRef = useRef<ScrollView>(null);

  const { username, profile_photo } = useLocalSearchParams<{
    username: string;
    profile_photo: string;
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

  const photoUrl = profile_photo ? `${API_URL}${profile_photo}` : null;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "android" ? "padding" : "height"}
    >
      <View style={styles.chatContainer}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </Pressable>

          <View style={styles.profileCircle}>
            {photoUrl ? (
              <Image source={{ uri: photoUrl }} style={styles.profileImage} />
            ) : (
              <Text style={styles.profileLetter}>
                {username?.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>

          <View style={styles.headerInfo}>
            <Text style={styles.username} numberOfLines={1}>
              {username}
            </Text>

            <Text style={styles.status}>Chat</Text>
          </View>
        </View>

        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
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
            placeholderTextColor="#777785"
            value={search}
            onChangeText={setSearch}
            multiline
          />

          <Pressable
            style={({ pressed }) => [
              styles.sendButton,
              pressed && styles.sendButtonPressed,
            ]}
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
            <Ionicons name="send" size={20} color="white" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0C0B0F",
  },

  chatContainer: {
    flex: 1,
    width: "100%",
  },

  header: {
    height: 100,
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 15,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#292932",
    backgroundColor: "#0C0B0F",
  },
  backButton: {
    width: 42,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 5,
  },

  profileCircle: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#292932",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#CD84EA",
    overflow: "hidden",
  },

  profileImage: {
    width: 45,
    height: 45,
    borderRadius: 23,
  },

  profileLetter: {
    color: "#CD84EA",
    fontSize: 20,
    fontWeight: "bold",
  },

  headerInfo: {
    marginLeft: 12,
    flex: 1,
  },

  username: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },

  status: {
    color: "#777785",
    fontSize: 12,
    marginTop: 2,
  },

  messagesContainer: {
    flex: 1,
    width: "100%",
  },

  messagesContent: {
    paddingTop: 15,
    paddingBottom: 15,
    paddingHorizontal: 10,
  },

  sendbar: {
    minHeight: 55,
    maxHeight: 120,
    width: "92%",
    backgroundColor: "#292932",
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    paddingRight: 7,
    marginBottom: 10,
    alignSelf: "center",
    borderWidth: 1,
    borderColor: "#34343f",
  },

  input: {
    flex: 1,
    color: "white",
    fontSize: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },

  sendButton: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: "#8E00A8",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },

  sendButtonPressed: {
    backgroundColor: "#6A007F",
    transform: [{ scale: 0.94 }],
  },
});
