import ChatBox from "@/components/chatboxes";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
  const [typing, setTyping] = useState(false);
  const socket = useRef<WebSocket | null>(null);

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

    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    AsyncStorage.getItem("access_token").then((token) => {
      if (!token || !active) return;
      const ws = new WebSocket(`${API_URL.replace("http", "ws")}/ws?token=${encodeURIComponent(token)}`);
      socket.current = ws;
      ws.onmessage = ({ data }) => {
        const event = JSON.parse(data);
        if (event.type === "message" && event.message.receiver === username) setMessages((old) => [...old, [0,event.message.id,event.message.content,null,null,event.message.sender,event.message.receiver]]);
        if (event.type === "typing" && event.username === username) {
          setTyping(event.typing); clearTimeout(timer);
          if (event.typing) timer = setTimeout(() => setTyping(false), 2500);
        }
      };
    });
    return () => { active = false; socket.current?.close(); clearTimeout(timer); };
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
          <Pressable
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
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

            <Text style={styles.status}>{typing ? "Typing…" : "Chat"}</Text>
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
            onChangeText={(text) => {
              setSearch(text);
              if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify({type:"typing",receiver:username,typing:!!text}));
            }}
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
                socket.current?.send(JSON.stringify({type:"message",receiver:username,content:search}));
                await restoreUser(username);

                setSearch("");
              } catch (error) {
                console.error("Error sending message:", error);
              }
            }}
          >
            <Ionicons name="send" size={19} color="#FFFFFF" />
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
    paddingHorizontal: 15,
    paddingBottom: 12,
    backgroundColor: "#0C0B0F",
    borderBottomWidth: 1,
    borderBottomColor: "#292932",
    flexDirection: "row",
    alignItems: "flex-end",
  },

  backButton: {
    width: 42,
    height: 42,
    marginRight: 6,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
  },

  backButtonPressed: {
    backgroundColor: "#1A1920",
  },

  profileCircle: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#292932",
    borderWidth: 1,
    borderColor: "#CD84EA",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  profileImage: {
    width: "100%",
    height: "100%",
  },

  profileLetter: {
    color: "#CD84EA",
    fontSize: 20,
    fontWeight: "bold",
  },

  headerInfo: {
    flex: 1,
    marginLeft: 12,
    paddingBottom: 2,
  },

  username: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },

  status: {
    marginTop: 3,
    color: "#777785",
    fontSize: 12,
  },

  messagesContainer: {
    flex: 1,
    width: "100%",
  },

  messagesContent: {
    paddingTop: 18,
    paddingBottom: 18,
    paddingHorizontal: 12,
  },

  sendbar: {
    width: "92%",
    minHeight: 55,
    maxHeight: 120,
    marginBottom: 30,
    paddingLeft: 20,
    paddingRight: 7,
    alignSelf: "center",
    backgroundColor: "#292932",
    borderWidth: 1,
    borderColor: "#34343F",
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
  },

  input: {
    flex: 1,
    paddingTop: 10,
    paddingBottom: 10,
    color: "#FFFFFF",
    fontSize: 16,
  },

  sendButton: {
    width: 43,
    height: 43,
    marginLeft: 8,
    borderRadius: 22,
    backgroundColor: "#8E00A8",
    justifyContent: "center",
    alignItems: "center",
  },

  sendButtonPressed: {
    backgroundColor: "#6A007F",
    transform: [{ scale: 0.94 }],
  },
});
