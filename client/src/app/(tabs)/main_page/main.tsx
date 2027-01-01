import GroupRow from "@/components/grouprow";
import Usr from "@/components/usr";
import { useUsers } from "@/contex/usercontex";
import {
  Group,
  groupMessages,
  lastMessageOf,
  sortGroupsByActivity,
} from "@/utils/groups";
import { ChatMessage } from "@/utils/messages";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Messages from "../../../../script/main/messages";

const PREVIEW_INTERVAL_MS = 5000;

export default function Main() {
  const {
    users,
    groups,
    groupsLoading,
    groupsError,
    removeUser,
    refreshGroups,
  } = useUsers();

  const insets = useSafeAreaInsets();

  const [selectedUser, setSelectedUser] = useState<{
    id: string;
    username: string;
    profile_photo: string;
  } | null>(null);

  const [lastMessages, setLastMessages] = useState<
    Record<string, ChatMessage | null>
  >({});

  const groupIds = useMemo(
    () => groups.map((group) => group.id).join("|"),
    [groups],
  );

  // The conversation list shows each group's latest message. The backend has
  // no "last message" endpoint, so the (single, in practice) group feed is
  // read while this screen is focused only.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadPreviews = async () => {
        await refreshGroups();

        if (!groupIds) {
          if (active) {
            setLastMessages({});
          }

          return;
        }

        const messagesService = new Messages();
        const entries = await Promise.all(
          groupIds.split("|").map(async (id) => {
            try {
              const rows = await messagesService.get_group_msg(id);
              const last = lastMessageOf(groupMessages(rows, id));

              return [id, last] as const;
            } catch (error) {
              console.log("GROUP PREVIEW ERROR:", error);

              return [id, null] as const;
            }
          }),
        );

        if (active) {
          setLastMessages(Object.fromEntries(entries));
        }
      };

      loadPreviews();

      const interval = setInterval(loadPreviews, PREVIEW_INTERVAL_MS);

      return () => {
        active = false;
        clearInterval(interval);
      };
    }, [groupIds, refreshGroups]),
  );

  const orderedGroups: Group[] = useMemo(
    () => sortGroupsByActivity(groups, lastMessages),
    [groups, lastMessages],
  );

  const openGroup = (group: Group) => {
    router.push({
      pathname: "/main_page/grouppage",
      params: {
        group_id: group.id,
        name: group.name,
        description: group.description,
        profile_photo: group.photoUrl ?? "",
        created_by: group.createdBy,
        created_at: group.createdAt ?? "",
        rowid: group.rowid !== null ? String(group.rowid) : "",
      },
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top },
        ]}
      >
        <View style={styles.page}>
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
              accessibilityRole="button"
              accessibilityLabel="Search people"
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

            {users.length === 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Find people to message"
                style={({ pressed }) => [
                  styles.emptyCard,
                  pressed && styles.emptyCardPressed,
                ]}
                onPress={() => router.push("/main_page/search")}
              >
                <Ionicons name="chatbubbles-outline" size={22} color="#A66CFF" />

                <View style={styles.emptyBody}>
                  <Text style={styles.emptyTitle}>No conversations yet</Text>
                  <Text style={styles.emptyText}>
                    Search for someone to start messaging.
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={20} color="#777887" />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleContainer}>
              <View style={styles.groupDot} />
              <Text style={styles.sectionTitle}>Groups</Text>
            </View>

            <View style={styles.groupHeaderRight}>
              <View style={styles.countBadge}>
                <Text style={styles.userCount}>{groups.length}</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Create or join a group"
                hitSlop={6}
                style={({ pressed }) => [
                  styles.addGroupButton,
                  pressed && styles.addGroupPressed,
                ]}
                onPress={() => router.push("/main_page/groupcreate")}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          <View style={styles.body}>
            {orderedGroups.map((group) => (
              <GroupRow
                key={group.id}
                group={group}
                lastMessage={lastMessages[group.id]}
                onPress={() => openGroup(group)}
              />
            ))}

            {groupsLoading && groups.length === 0 ? (
              <View style={styles.groupsState}>
                <ActivityIndicator size="small" color="#A66CFF" />
              </View>
            ) : null}

            {!groupsLoading && groupsError && groups.length === 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry loading groups"
                style={({ pressed }) => [
                  styles.emptyCard,
                  pressed && styles.emptyCardPressed,
                ]}
                onPress={refreshGroups}
              >
                <Ionicons
                  name="cloud-offline-outline"
                  size={22}
                  color="#777887"
                />

                <View style={styles.emptyBody}>
                  <Text style={styles.emptyTitle}>Couldn&apos;t load groups</Text>
                  <Text style={styles.emptyText}>Tap to try again.</Text>
                </View>

                <Ionicons name="refresh" size={19} color="#777887" />
              </Pressable>
            ) : null}

            {!groupsLoading && !groupsError && groups.length === 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Create or join a group"
                style={({ pressed }) => [
                  styles.emptyCard,
                  pressed && styles.emptyCardPressed,
                ]}
                onPress={() => router.push("/main_page/groupcreate")}
              >
                <Ionicons name="people-outline" size={22} color="#A66CFF" />

                <View style={styles.emptyBody}>
                  <Text style={styles.emptyTitle}>Start a group</Text>
                  <Text style={styles.emptyText}>
                    Create one, or join with a group ID.
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={20} color="#777887" />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.footer} />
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
    width: "100%",
    paddingBottom: 40,
  },

  page: {
    width: "100%",
    maxWidth: 780,
    alignSelf: "center",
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

  groupHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
  },

  addGroupButton: {
    width: 32,
    height: 32,
    marginLeft: 10,
    borderRadius: 16,
    backgroundColor: "#7627FF",
    alignItems: "center",
    justifyContent: "center",
  },

  addGroupPressed: {
    backgroundColor: "#5F1FD6",
    transform: [{ scale: 0.94 }],
  },

  body: {
    paddingBottom: 8,
  },

  userItem: {
    paddingHorizontal: 8,
  },

  emptyCard: {
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 68,
    borderRadius: 18,
    backgroundColor: "#15141B",
    borderWidth: 1,
    borderColor: "#24222D",
    flexDirection: "row",
    alignItems: "center",
  },

  emptyCardPressed: {
    backgroundColor: "#1D1A27",
  },

  emptyBody: {
    flex: 1,
    marginHorizontal: 12,
  },

  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },

  emptyText: {
    marginTop: 3,
    color: "#777584",
    fontSize: 12,
  },

  groupsState: {
    paddingVertical: 18,
    alignItems: "center",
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
    maxWidth: 420,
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
