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
  const { users, groups, removeUser } = useUsers();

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
            <Text style={styles.subtitle}>Messages & groups</Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.searchIconButton,
              pressed && styles.searchPressed,
            ]}
            onPress={() => {
              router.push("/main_page/search");
            }}
          >
            <Text style={styles.searchIcon}>⌕</Text>
          </Pressable>
        </View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.sectionDot} />
            <Text style={styles.sectionTitle}>Messages</Text>
          </View>

          <View style={styles.countBadge}>
            <Text style={styles.userCount}>{users.length}</Text>
          </View>
        </View>
        <View style={styles.body}>
          {users.map((user) => (
            <View key={user.id} style={styles.userItem}>
              <Usr
                profile_photo={user.profile_photo}
                name={user.username}
                onLongPress={() => setSelectedUser(user)}
              />
            </View>
          ))}
        </View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.groupDot} />
            <Text style={styles.sectionTitle}>Groups</Text>
          </View>

          <View style={styles.countBadge}>
            <Text style={styles.userCount}>{groups.length}</Text>
          </View>
        </View>

        <View style={styles.body}>
          {groups.map((group) => (
            <Pressable
              key={group.id}
              style={({ pressed }) => [
                styles.group,
                pressed && styles.groupPressed,
              ]}
              onPress={() =>
                router.push({
                  pathname: "/main_page/grouppage",
                  params: {
                    group_id: group.id,
                    name: group.name,
                    profile_photo: group.profile_photo,
                  },
                })
              }
            >
              <View style={styles.groupIcon}>
                <Text style={styles.groupIconText}>
                  {group.name?.charAt(0)?.toUpperCase() || "G"}
                </Text>
              </View>

              <View style={styles.groupInfo}>
                <Text style={styles.groupName} numberOfLines={1}>
                  {group.name}
                </Text>

                {group.description ? (
                  <Text style={styles.groupDescription} numberOfLines={1}>
                    {group.description}
                  </Text>
                ) : (
                  <Text style={styles.groupDescription} numberOfLines={1}>
                    Group
                  </Text>
                )}
              </View>

              <Text style={styles.groupArrow}>›</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.footer}></View>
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
            <View style={styles.modalHandle} />

            <Text style={styles.panelTitle}>{selectedUser?.username}</Text>

            <Text style={styles.panelSubtitle}>Manage this conversation</Text>

            <Pressable
              style={({ pressed }) => [
                styles.deleteButton,
                pressed && styles.deletePressed,
              ]}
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
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.cancelPressed,
              ]}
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
    paddingBottom: 40,
  },
  header: {
    height: 125,
    paddingHorizontal: 24,
    paddingTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  teloContainer: {
    justifyContent: "center",
  },

  teloLabel: {
    color: "#FFFFFF",
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1.5,
  },

  subtitle: {
    marginTop: 2,
    color: "#777584",
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.3,
  },

  searchIconButton: {
    width: 48,
    height: 48,
    marginTop: 8,
    borderRadius: 24,
    backgroundColor: "#18171E",
    borderWidth: 1,
    borderColor: "#2D2B36",
    alignItems: "center",
    justifyContent: "center",
  },

  searchPressed: {
    backgroundColor: "#24212D",
    transform: [{ scale: 0.95 }],
  },

  searchIcon: {
    color: "#FFFFFF",
    fontSize: 30,
    marginTop: -3,
  },
  sectionHeader: {
    height: 56,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: "#201F26",
  },

  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  sectionDot: {
    width: 7,
    height: 7,
    marginRight: 10,
    borderRadius: 4,
    backgroundColor: "#8A3FFC",
  },

  groupDot: {
    width: 7,
    height: 7,
    marginRight: 10,
    borderRadius: 4,
    backgroundColor: "#A66CFF",
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.1,
  },

  countBadge: {
    minWidth: 28,
    height: 26,
    paddingHorizontal: 8,
    borderRadius: 13,
    backgroundColor: "#191820",
    borderWidth: 1,
    borderColor: "#292732",
    alignItems: "center",
    justifyContent: "center",
  },

  userCount: {
    color: "#8E8A9C",
    fontSize: 12,
    fontWeight: "600",
  },
  body: {
    paddingBottom: 8,
  },

  userItem: {
    paddingHorizontal: 8,
  },
  group: {
    marginHorizontal: 16,
    marginVertical: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 70,
    borderRadius: 18,
    backgroundColor: "#15141B",
    borderWidth: 1,
    borderColor: "#24222D",
    flexDirection: "row",
    alignItems: "center",
  },

  groupPressed: {
    backgroundColor: "#1D1A27",
    transform: [{ scale: 0.985 }],
  },

  groupIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#7627FF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7627FF",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },

  groupIconText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },

  groupInfo: {
    flex: 1,
    marginLeft: 13,
    marginRight: 8,
  },

  groupName: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  groupDescription: {
    marginTop: 4,
    color: "#777584",
    fontSize: 12,
  },

  groupArrow: {
    color: "#666370",
    fontSize: 28,
    fontWeight: "300",
    marginRight: 2,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },

  panel: {
    width: "100%",
    padding: 22,
    paddingTop: 14,
    backgroundColor: "#1B1A22",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#34313F",
  },

  modalHandle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    marginBottom: 22,
    borderRadius: 3,
    backgroundColor: "#4A4755",
  },

  panelTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
  },

  panelSubtitle: {
    marginTop: 5,
    marginBottom: 22,
    color: "#777584",
    fontSize: 13,
  },

  deleteButton: {
    padding: 15,
    borderRadius: 14,
    backgroundColor: "#B92F3A",
    alignItems: "center",
  },

  deletePressed: {
    backgroundColor: "#922832",
    transform: [{ scale: 0.98 }],
  },

  deleteText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  cancelButton: {
    marginTop: 8,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
  },

  cancelPressed: {
    backgroundColor: "#24232B",
  },

  cancelText: {
    color: "#A7A4B1",
    fontSize: 15,
    fontWeight: "600",
  },
  footer: {
    height: 100,
  },
});
