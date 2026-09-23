import Usr from "@/components/usr";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useUsers } from "../../../contex/usercontex";

export default function Main() {
  const { users, removeUser } = useUsers();
  // console.log(users);
  const [selectedUser, setSelectedUser] = useState<{
    id: string;
    username: string;
    profile_photo: string;
  } | null>(null);

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header_image}>
          <Image
            source={require("../../../../public/logo3.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [
              styles.searchButton,
              pressed && styles.searchButtonPressed,
            ]}
            onPress={() => {
              router.push("/main_page/search");
            }}
          >
            <Ionicons name="search-outline" size={21} color="#777887" />

            <Text style={styles.placeholder}>Search</Text>
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Messages</Text>
          <Text style={styles.userCount}>{users.length}</Text>
        </View>

        <View style={styles.body}>
          {users.map((user) => (
            <Usr
              key={user.id}
              profile_photo={user.profile_photo}
              name={user.username}
              onLongPress={() => setSelectedUser(user)}
            />
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={selectedUser !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedUser(null)}
      >
        <Pressable
          style={styles.modalBackground}
          onPress={() => setSelectedUser(null)}
        >
          <Pressable style={styles.panel} onPress={() => {}}>
            <Text style={styles.panelTitle}>{selectedUser?.username}</Text>

            <Pressable
              style={styles.deleteButton}
              onPress={() => {
                if (selectedUser) {
                  removeUser(selectedUser.id);
                  setSelectedUser(null);
                }
              }}
            >
              <Text style={styles.deleteText}>Delete User</Text>
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={() => setSelectedUser(null)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0C0B0F",
  },

  scrollContent: {
    paddingBottom: 20,
  },

  header_image: {
    height: 145,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 15,
  },

  logo: {
    width: 175,
    height: 175,
  },

  header: {
    height: 105,
    alignItems: "center",
    justifyContent: "center",
  },

  searchButton: {
    height: 48,
    width: "88%",
    backgroundColor: "#292932",
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,

    borderWidth: 1,
    borderColor: "#33333D",
  },

  searchButtonPressed: {
    opacity: 0.75,
  },

  placeholder: {
    marginLeft: 10,
    color: "#777887",
    fontSize: 16,
  },

  sectionHeader: {
    height: 50,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",

    borderTopWidth: 1,
    borderColor: "#29282F",
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "600",
  },

  userCount: {
    marginLeft: 8,
    color: "#777887",
    fontSize: 13,
  },

  body: {
    paddingBottom: 10,
  },

  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "center",
    alignItems: "center",
  },

  panel: {
    width: "80%",
    backgroundColor: "#292932",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#3A3944",
  },

  panelTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
  },

  deleteButton: {
    backgroundColor: "#d32f2f",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },

  deleteText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },

  cancelButton: {
    marginTop: 10,
    padding: 14,
    alignItems: "center",
  },

  cancelText: {
    color: "#aaa",
    fontSize: 16,
  },
});
