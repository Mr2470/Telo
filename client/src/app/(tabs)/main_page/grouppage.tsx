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

const API_URL = "http://194.48.198.64:8080";

export default function GroupChatPage() {
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [typing, setTyping] = useState<string[]>([]);
  const [adminModal, setAdminModal] = useState(false);
  const [adminName, setAdminName] = useState("");
  const [admins, setAdmins] = useState<string[]>([]);
  const socket = useRef<WebSocket | null>(null);

  const scrollViewRef = useRef<ScrollView>(null);

  const { group_id, name, profile_photo } = useLocalSearchParams<{
    group_id: string;
    name: string;
    profile_photo: string;
  }>();

  useEffect(() => {
    const messagesInstance = new Messages();

    const loadMessages = async () => {
      try {
        const result = await messagesInstance.get_group_msg(group_id);

        if (result) {
          setMessages(result);
        }
      } catch (error) {
        console.error("Error loading group messages:", error);
      }
    };

    loadMessages();

    let active = true;
    AsyncStorage.getItem("access_token").then((token) => {
      if (!token || !active) return;
      const ws = new WebSocket(`${API_URL.replace("http", "ws")}/ws?token=${encodeURIComponent(token)}`);
      socket.current = ws;
      ws.onmessage = ({ data }) => {
        const event = JSON.parse(data);
        if (event.type === "message" && event.message.receiver === group_id) setMessages((old) => [...old, [0,event.message.id,event.message.content,null,null,event.message.sender,event.message.receiver]]);
        if (event.type === "typing") setTyping((old) => event.typing ? [...new Set([...old,event.username])] : old.filter((name) => name !== event.username));
      };
    });
    return () => { active = false; socket.current?.close(); };
  }, [group_id]);

  useEffect(() => {
    AsyncStorage.getItem("access_token").then(async (token) => {
      if (!token) return;
      const response = await fetch(`${API_URL}/groups/${group_id}/members`, {headers:{Authorization:`Bearer ${token}`}});
      if (response.ok) setAdmins((await response.json()).filter((member:any) => ["owner","admin"].includes(member.role)).map((member:any) => member.username));
    });
  }, [group_id]);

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
              <Ionicons name="people" size={22} color="#CD84EA" />
            )}
          </View>

          <View style={styles.headerInfo}>
            <Text style={styles.username} numberOfLines={1}>
              {name}
            </Text>

            <Text style={styles.status}>{typing.length ? `${typing.join(", ")} typing…` : `Admins: ${admins.join(", ") || "none"}`}</Text>
          </View>

          <Pressable style={styles.moreButton} onPress={() => setAdminModal(true)}>
            <Ionicons name="ellipsis-vertical" size={22} color="#FFFFFF" />
          </Pressable>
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
          <Pressable style={styles.attachButton}>
            <Ionicons name="add" size={25} color="#A8A5B2" />
          </Pressable>

          <TextInput
            style={styles.input}
            placeholder="Message group..."
            placeholderTextColor="#777785"
            value={search}
            onChangeText={(text) => {
              setSearch(text);
              if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify({type:"typing",receiver:group_id,group:true,typing:!!text}));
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
                socket.current?.send(JSON.stringify({type:"message",receiver:group_id,group:true,content:search}));

                setSearch("");
              } catch (error) {
                console.error("Error sending group message:", error);
              }
            }}
          >
            <Ionicons name="send" size={19} color="#FFFFFF" />
          </Pressable>
        </View>
        {adminModal && <View style={{position:"absolute",top:120,left:24,right:24,padding:18,backgroundColor:"#292932",borderRadius:16,zIndex:10}}>
          <Text style={{color:"white",marginBottom:10}}>Add group admin</Text>
          <TextInput value={adminName} onChangeText={setAdminName} placeholder="Username" placeholderTextColor="#999" style={{color:"white",padding:10,backgroundColor:"#17151D"}} />
          <Pressable onPress={async () => {
            const token = await AsyncStorage.getItem("access_token");
            const response = await fetch(`${API_URL}/groups/add-member`, {method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({group_id,username:adminName})});
            if (response.ok) { setAdmins((old) => [...new Set([...old,adminName])]); setAdminName(""); setAdminModal(false); }
          }}><Text style={{color:"#CD84EA",padding:12}}>Promote</Text></Pressable>
          <Pressable onPress={() => setAdminModal(false)}><Text style={{color:"white",padding:8}}>Close</Text></Pressable>
        </View>}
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
    marginRight: 7,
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

  moreButton: {
    width: 42,
    height: 42,
    marginLeft: 5,
    marginBottom: 0,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 21,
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
    paddingLeft: 8,
    paddingRight: 7,
    alignSelf: "center",
    backgroundColor: "#292932",
    borderWidth: 1,
    borderColor: "#34343F",
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
  },

  attachButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },

  input: {
    flex: 1,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 4,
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
