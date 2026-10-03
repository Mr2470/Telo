import Usr from "@/components/usr";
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
        <View style={styles.header}>
          <View style={styles.teloContainer}>
            <Text style={styles.teloLabel}>Telo</Text>
          </View>

          <Pressable
            style={styles.searchIconButton}
            onPress={() => {
              router.push("/main_page/search");
            }}
          >
            <Text style={styles.searchIcon}>⌕</Text>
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

  header: {
    height: 105,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  teloContainer: {},

  teloLabel: {
    marginTop: 30,
    color: "white",
    fontSize: 40,
    fontWeight: "bold",
  },

  searchIconButton: {
    width: 40,
    height: 40,
    marginTop: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  searchIcon: {
    color: "white",
    fontSize: 28,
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
    padding: 20,
    backgroundColor: "#292932",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#3A3944",
  },

  panelTitle: {
    marginBottom: 20,
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
  },

  deleteButton: {
    padding: 14,
    backgroundColor: "#d32f2f",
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
