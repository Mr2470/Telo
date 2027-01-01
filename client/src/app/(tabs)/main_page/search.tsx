import ConfirmDialog from "@/components/confirmdialog";
import MembershipRepair from "@/components/membershiprepair";
import Usr from "@/components/usr";
import { useUsers } from "@/contex/usercontex";
import {
  findOrphanedMembership,
  Group,
  GroupMember,
  mapGroupRow,
  mapGroups,
  mapMembers,
} from "@/utils/groups";
import { mapUserRecord } from "@/utils/profile";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getStoredUsername } from "../../../../script/auth/session";
import Search from "../../../../script/main/search";
import Groups from "../../../../script/main/groups";

type User = {
  id: string;
  username: string;
  profile_photo: string;
};

const DEBOUNCE_MS = 250;

function joinError(error: unknown): string {
  const status = (error as { status?: number })?.status;
  const detail = (error as { detail?: string | null })?.detail;

  if (status === 401) {
    return "Your session expired. Log in again to search and join.";
  }

  if (status === 400) {
    return detail || "The server rejected this group ID.";
  }

  if (status === 500) {
    return "The server couldn't add you to this group. Try again.";
  }

  return "Couldn't reach Telo. Check your connection and try again.";
}

export default function SearchPage() {
  const insets = useSafeAreaInsets();
  const { groups: myGroups, refreshGroups } = useUsers();

  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [joinTarget, setJoinTarget] = useState<Group | null>(null);
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinErrorText, setJoinErrorText] = useState<string | null>(null);

  // A leftover membership row for a deleted group blocks every join on this
  // backend. It is only cleaned up after the user confirms.
  const [staleMembership, setStaleMembership] = useState<GroupMember | null>(null);
  const [repairBusy, setRepairBusy] = useState(false);
  const [repairError, setRepairError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const detectStaleMembership = useCallback(async () => {
    const username = await getStoredUsername();

    if (!username) {
      return null;
    }

    const service = new Groups();
    const [groupRows, memberRows] = await Promise.all([
      service.get_my_groups(),
      service.get_all_members(),
    ]);

    return findOrphanedMembership(
      mapMembers(memberRows),
      mapGroups(groupRows),
      username,
    );
  }, []);

  useEffect(() => {
    const query = search.trim();

    if (!query) {
      requestIdRef.current += 1;

      // Clearing runs in a promise callback so no state is set synchronously
      // inside the effect body.
      Promise.resolve().then(() => {
        setUsers([]);
        setGroups([]);
        setError(null);
        setLoading(false);
      });

      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    Promise.resolve().then(() => {
      setLoading(true);
      setError(null);
    });

    const timer = setTimeout(async () => {
      try {
        const searchInstance = new Search();
        const result = await searchInstance.search_by_key(query);

        // A slower earlier request must never overwrite newer results.
        if (requestId !== requestIdRef.current) {
          return;
        }

        if (result === null) {
          setUsers([]);
          setGroups([]);
          setError("Log in again to search for people.");
          return;
        }

        if (!Array.isArray(result)) {
          setUsers([]);
          setGroups([]);
          return;
        }

        const nextUsers: User[] = [];
        const nextGroups: Group[] = [];

        for (const row of result) {
          if (Array.isArray(row) && row.length >= 10) {
            const profile = mapUserRecord(row);

            if (profile) {
              nextUsers.push({
                id: profile.id,
                username: profile.username,
                profile_photo: profile.photoUrl ?? "",
              });
            }
          } else {
            const group = mapGroupRow(row);

            if (group) {
              nextGroups.push(group);
            }
          }
        }

        setUsers(nextUsers);
        setGroups(nextGroups);
      } catch (searchError) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        console.log("SEARCH ERROR:", searchError);
        setUsers([]);
        setGroups([]);
        setError(
          (searchError as { status?: number })?.status === 401
            ? "Your session expired. Log in again to search."
            : "Search is unavailable right now. Try again.",
        );
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [search]);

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

  const confirmJoin = async () => {
    if (!joinTarget || joinBusy) {
      return;
    }

    const target = joinTarget;

    setJoinBusy(true);
    setJoinErrorText(null);

    try {
      const service = new Groups();

      await service.join_group(target.id);
      await refreshGroups();

      setJoinTarget(null);
      openGroup(target);
    } catch (error) {
      const status = (error as { status?: number })?.status;
      const detail = (error as { detail?: string | null })?.detail;

      // The backend answers 400 when the account is already a member; opening
      // the group is the useful outcome in that case.
      if (
        status === 400 &&
        detail?.toLowerCase().includes("already exists")
      ) {
        setJoinTarget(null);
        openGroup(target);

        return;
      }

      if (status === 500) {
        try {
          const stale = await detectStaleMembership();

          if (stale) {
            setStaleMembership(stale);
            setRepairError(null);
            return;
          }

          if (myGroups.length > 0) {
            setJoinErrorText(
              `This server allows one group per account. You're already in ${myGroups[0].name}; leave it before joining another group.`,
            );

            return;
          }
        } catch (detectError) {
          console.log("GROUP MEMBERSHIP CHECK ERROR:", detectError);
        }
      }

      setJoinErrorText(joinError(error));
    } finally {
      setJoinBusy(false);
    }
  };

  const cancelRepair = () => {
    if (repairBusy) {
      return;
    }

    setStaleMembership(null);
    setJoinTarget(null);
    setRepairError(null);
    setJoinErrorText(null);
  };

  const confirmRepair = async () => {
    if (!joinTarget || !staleMembership || repairBusy) {
      return;
    }

    const target = joinTarget;

    setRepairBusy(true);
    setRepairError(null);

    try {
      const service = new Groups();

      await service.remove_member(
        staleMembership.groupId,
        staleMembership.userId,
      );
      await service.join_group(target.id);
      await refreshGroups();

      setStaleMembership(null);
      setJoinTarget(null);
      setJoinErrorText(null);
      openGroup(target);
    } catch (repairFailure) {
      console.log("GROUP MEMBERSHIP REPAIR ERROR:", repairFailure);
      setRepairError(joinError(repairFailure));
    } finally {
      setRepairBusy(false);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();

      return;
    }

    router.replace("/main_page/main");
  };

  const hasResults = users.length > 0 || groups.length > 0;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.titleRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={goBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backPressed,
            ]}
          >
            <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.title}>Search</Text>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={21} color="#8B8A99" />

          <TextInput
            style={styles.input}
            placeholder="Search people or paste a group ID"
            placeholderTextColor="#777887"
            value={search}
            onChangeText={setSearch}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
          />

          {loading ? <ActivityIndicator size="small" color="#8B8A99" /> : null}

          {search.length > 0 && !loading ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={8}
              onPress={() => setSearch("")}
            >
              <Ionicons name="close-circle" size={20} color="#777887" />
            </Pressable>
          ) : null}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <ScrollView
        style={styles.results}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.resultsContent}
      >
        {groups.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Groups</Text>

              <View style={styles.countBadge}>
                <Text style={styles.userCount}>{groups.length}</Text>
              </View>
            </View>

            {groups.map((group) => (
              <Pressable
                key={group.id}
                accessibilityRole="button"
                accessibilityLabel={`Join group ${group.name}`}
                onPress={() => {
                  setJoinErrorText(null);
                  setJoinTarget(group);
                }}
                style={({ pressed }) => [
                  styles.groupRow,
                  pressed && styles.groupRowPressed,
                ]}
              >
                <View style={styles.groupIcon}>
                  <Text style={styles.groupIconText}>
                    {group.name.charAt(0).toUpperCase() || "G"}
                  </Text>
                </View>

                <View style={styles.groupInfo}>
                  <Text style={styles.groupName} numberOfLines={1}>
                    {group.name}
                  </Text>

                  <Text style={styles.groupMeta} numberOfLines={1}>
                    {group.description.trim() || "Group"} · Tap to join
                  </Text>
                </View>

                <Ionicons name="enter-outline" size={20} color="#CD84EA" />
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          {groups.length > 0 ? (
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>People</Text>

              <View style={styles.countBadge}>
                <Text style={styles.userCount}>{users.length}</Text>
              </View>
            </View>
          ) : null}

          {users.map((user) => (
            <Usr
              key={user.id}
              profile_photo={user.profile_photo}
              name={user.username}
            />
          ))}
        </View>

        {!hasResults && !loading ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name={search.trim() ? "search-outline" : "people-outline"}
                size={30}
                color="#777887"
              />
            </View>

            <Text style={styles.emptyTitle}>
              {search.trim() ? "No matches" : "Find someone"}
            </Text>

            <Text style={styles.emptyText}>
              {search.trim()
                ? "Search usernames, or paste a group ID to join that group."
                : "Search for people by username, or paste a group ID to join a group."}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={joinTarget !== null && staleMembership === null}
        title={`Join ${joinTarget?.name ?? "this group"}?`}
        message="You'll be added to this group as a member. This server allows one group per account."
        confirmLabel="Join group"
        busy={joinBusy}
        error={joinErrorText}
        onConfirm={confirmJoin}
        onCancel={() => {
          if (!joinBusy) {
            setJoinTarget(null);
            setJoinErrorText(null);
          }
        }}
      />

      <MembershipRepair
        visible={staleMembership !== null}
        action="join"
        groupName={joinTarget?.name}
        busy={repairBusy}
        error={repairError}
        onConfirm={confirmRepair}
        onCancel={cancelRepair}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0C0B0F",
  },

  header: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingBottom: 18,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  backButton: {
    width: 40,
    height: 40,
    marginRight: 6,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  backPressed: {
    backgroundColor: "#1A1920",
  },

  title: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.5,
  },

  searchBar: {
    height: 52,
    width: "100%",
    paddingHorizontal: 17,
    backgroundColor: "#1A1920",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#302E38",
    flexDirection: "row",
    alignItems: "center",
  },

  input: {
    flex: 1,
    marginLeft: 11,
    marginRight: 8,
    color: "#FFFFFF",
    fontSize: 16,
  },

  error: {
    marginTop: 10,
    color: "#FF9A9A",
    fontSize: 12,
  },

  results: {
    flex: 1,
    width: "100%",
  },

  resultsContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 40,
  },

  section: {
    marginTop: 8,
  },

  sectionHeaderRow: {
    height: 40,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },

  countBadge: {
    minWidth: 25,
    height: 25,
    marginLeft: 9,
    paddingHorizontal: 7,
    backgroundColor: "#292732",
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  userCount: {
    color: "#9997A7",
    fontSize: 12,
    fontWeight: "600",
  },

  groupRow: {
    marginHorizontal: 8,
    marginVertical: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 72,
    borderRadius: 18,
    backgroundColor: "#15141B",
    borderWidth: 1,
    borderColor: "#24222D",
    flexDirection: "row",
    alignItems: "center",
  },

  groupRowPressed: {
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

  groupMeta: {
    marginTop: 4,
    color: "#777584",
    fontSize: 12,
  },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 70,
    paddingHorizontal: 40,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    marginBottom: 18,
    backgroundColor: "#1A1920",
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "#302E38",
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    marginBottom: 7,
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },

  emptyText: {
    color: "#777887",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
  },
});
