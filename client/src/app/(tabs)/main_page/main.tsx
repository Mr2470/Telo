import Usr from "@/components/usr";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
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

  // console.log("MAIN USERS:", users);
  const [selectedUser, setSelectedUser] = useState<{
    id: string;
    username: string;
    profile_photo: string;
  } | null>(null);

  return (
    <View style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <View style={styles.labelContainer}>
            <Text style={styles.label}>Telo</Text>
          </View>

          <Pressable
            style={styles.searchButton}
            onPress={() => {
              router.push("/main_page/search");
            }}
          >
            <Ionicons name="search-outline" size={20} color="#626572" />

            <Text style={styles.placeholder}>Search</Text>
          </Pressable>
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
    backgroundColor: "black",
  },

  header: {
    padding: 10,
    height: 200,
    alignItems: "center",
  },

  labelContainer: {},

  label: {
    marginTop: 35,
    color: "white",
    fontSize: 30,
    fontWeight: "bold",
  },

  searchButton: {
    marginTop: 45,
    height: 45,
    width: "90%",
    backgroundColor: "#292932",
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },

  placeholder: {
    marginLeft: 10,
    color: "#626572",
    fontSize: 16,
  },

  body: {
    flex: 1,
    borderTopWidth: 2,
    borderColor: "white",
  },

  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },

  panel: {
    width: "80%",
    backgroundColor: "#292932",
    borderRadius: 20,
    padding: 20,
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
