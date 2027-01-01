import MembershipRepair from "@/components/membershiprepair";
import { useUsers } from "@/contex/usercontex";
import {
  findMembership,
  findOrphanedMembership,
  Group,
  GroupMember,
  mapCreatedGroup,
  mapGroups,
  mapMembers,
} from "@/utils/groups";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getStoredUsername } from "../../../../script/auth/session";
import Groups from "../../../../script/main/groups";

type Mode = "create" | "join";

type MembershipState = {
  groups: Group[];
  membership: GroupMember | null;
  stale: GroupMember | null;
};

type RepairAction =
  | { type: "join"; groupId: string }
  | { type: "create"; name: string; description: string };

/** Maps group API failures to messages that are true for this backend. */
function groupError(error: unknown, action: "create" | "join" = "join"): string {
  const status = (error as { status?: number })?.status;
  const detail = (error as { detail?: string | null })?.detail;

  if (status === 401) {
    return "Your session expired. Log in again to continue.";
  }

  if (status === 400) {
    if (detail && detail.toLowerCase().includes("already")) {
      return "You're already a member of this group.";
    }

    return detail || "The server rejected that group ID.";
  }

  if (status === 500) {
    return action === "create"
      ? "The server couldn't create the group. Your account may already have a group; leave it first."
      : "The server couldn't add you to this group. Try again.";
  }

  return "Couldn't reach Telo. Check your connection and try again.";
}

export default function GroupCreatePage() {
  const insets = useSafeAreaInsets();
  const { groups, groupsLoading, refreshGroups } = useUsers();

  const [mode, setMode] = useState<Mode>("create");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [groupId, setGroupId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The backend can leave a membership row behind for a deleted group. That
  // row is invisible in the group list but still blocks joins and creates, so
  // the user gets a confirmation before it is removed.
  const [staleMembership, setStaleMembership] = useState<GroupMember | null>(null);
  const [pendingRepair, setPendingRepair] = useState<RepairAction | null>(null);
  const [repairBusy, setRepairBusy] = useState(false);
  const [repairError, setRepairError] = useState<string | null>(null);

  const existingGroup: Group | null = groups.length > 0 ? groups[0] : null;
  const busy = submitting || groupsLoading;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();

      return;
    }

    router.replace("/main_page/main");
  };

  const openGroup = (group: Group) => {
    router.replace({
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

  /**
   * Reads the account's real groups and all membership rows. Used before a
   * create (the backend inserts the group row before the owner membership, so
   * a doomed create would leave an empty group behind) and after a failed
   * join to locate a membership whose group no longer exists.
   */
  const loadMembershipState = useCallback(async (): Promise<MembershipState | null> => {
    const username = await getStoredUsername();

    if (!username) {
      return null;
    }

    const service = new Groups();
    const [groupRows, memberRows] = await Promise.all([
      service.get_my_groups(),
      service.get_all_members(),
    ]);

    const loadedGroups = mapGroups(groupRows);
    const members = mapMembers(memberRows);

    return {
      groups: loadedGroups,
      membership: findMembership(members, username),
      stale: findOrphanedMembership(members, loadedGroups, username),
    };
  }, []);

  const createGroup = async () => {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (!trimmedName) {
      setError("Give your group a name first.");
      return;
    }

    if (submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Check first: POST /groups creates the group row before adding the
      // owner. If the owner membership is blocked, the failed request would
      // otherwise leave an empty group on the backend.
      let state: MembershipState | null = null;

      try {
        state = await loadMembershipState();
      } catch (checkError) {
        console.log("GROUP MEMBERSHIP CHECK ERROR:", checkError);
      }

      if (state?.stale) {
        setPendingRepair({
          type: "create",
          name: trimmedName,
          description: trimmedDescription,
        });
        setStaleMembership(state.stale);
        setRepairError(null);
        setError(
          "Your account has an outdated membership for a group that no longer exists. Remove it to create this group.",
        );

        return;
      }

      if (state?.membership) {
        const membership = state.membership;
        const existing =
          state.groups.find((group) => group.id === membership.groupId) ??
          state.groups[0];

        await refreshGroups();
        setError(
          existing
            ? `This server allows one group per account. You're already in ${existing.name}; leave it before creating another group.`
            : "This server allows one group per account, and your account already has a membership. Leave it before creating another group.",
        );

        return;
      }

      const service = new Groups();
      const response = await service.create_group(
        trimmedName,
        trimmedDescription,
      );
      const created = mapCreatedGroup(response?.group ?? response);

      await refreshGroups();

      if (!created) {
        setError(
          "The group was created, but the server didn't return it. Open it from the group list.",
        );

        return;
      }

      openGroup(created);
    } catch (createError) {
      console.log("GROUP CREATE ERROR:", createError);

      const status = (createError as { status?: number })?.status;

      if (status === 500) {
        try {
          const state = await loadMembershipState();

          if (state?.stale) {
            setPendingRepair({
              type: "create",
              name: trimmedName,
              description: trimmedDescription,
            });
            setStaleMembership(state.stale);
            setRepairError(null);
            setError(
              "The server couldn't create the group because your account has a membership for a group that no longer exists. Remove it and try again.",
            );

            return;
          }

          if (state?.membership) {
            const membership = state.membership;
            const existing =
              state.groups.find((group) => group.id === membership.groupId) ??
              state.groups[0];

            if (existing) {
              setError(
                `This server allows one group per account. You're already in ${existing.name}; leave it before creating another group.`,
              );

              return;
            }
          }
        } catch (checkError) {
          console.log("GROUP MEMBERSHIP CHECK ERROR:", checkError);
        }
      }

      setError(groupError(createError, "create"));
    } finally {
      setSubmitting(false);
    }
  };

  const joinGroup = async () => {
    const trimmedId = groupId.trim();

    if (!trimmedId) {
      setError("Paste the group ID you were given.");
      return;
    }

    if (submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);

    const service = new Groups();

    try {
      await service.join_group(trimmedId);
      await refreshGroups();

      // The join endpoint returns no body, so the group is read back to get its
      // real name and description before opening it.
      const rows = await service.get_my_groups();
      const joined = mapGroups(rows).find((group) => group.id === trimmedId);

      if (joined) {
        openGroup(joined);
      } else {
        setGroupId("");
        setError(
          "You joined, but the server didn't list the group. Pull it up from the Groups section.",
        );
      }
    } catch (joinError) {
      console.log("GROUP JOIN ERROR:", joinError);

      const status = (joinError as { status?: number })?.status;
      const detail = (joinError as { detail?: string | null })?.detail;

      // Already a member: the group is valid, so open it instead of showing
      // an error. A deleted group is a real 400 and keeps its message.
      if (status === 400 && detail?.toLowerCase().includes("already")) {
        try {
          const rows = await service.get_my_groups();
          const joined = mapGroups(rows).find((group) => group.id === trimmedId);

          if (joined) {
            openGroup(joined);
            return;
          }
        } catch (refreshError) {
          console.log("GROUP RELOAD ERROR:", refreshError);
        }
      }

      if (status === 500) {
        try {
          const state = await loadMembershipState();

          if (state?.stale) {
            setPendingRepair({ type: "join", groupId: trimmedId });
            setStaleMembership(state.stale);
            setRepairError(null);
            setError(
              "Your account has an outdated membership for a group that no longer exists. Remove it to join this group.",
            );

            return;
          }

          if (state?.membership) {
            const membership = state.membership;
            const existing =
              state.groups.find((group) => group.id === membership.groupId) ??
              state.groups[0];

            if (existing) {
              setError(
                `This server allows one group per account. You're already in ${existing.name}; leave it before joining another group.`,
              );

              return;
            }
          }
        } catch (detectError) {
          console.log("GROUP MEMBERSHIP CHECK ERROR:", detectError);
        }
      }

      setError(groupError(joinError));
    } finally {
      setSubmitting(false);
    }
  };

  const cancelRepair = () => {
    if (repairBusy) {
      return;
    }

    setStaleMembership(null);
    setPendingRepair(null);
    setRepairError(null);
  };

  const confirmRepair = async () => {
    if (!staleMembership || !pendingRepair || repairBusy) {
      return;
    }

    const action = pendingRepair;

    setRepairBusy(true);
    setRepairError(null);

    try {
      const service = new Groups();

      // The row belongs to the signed-in account and its group is absent from
      // GET /contacts/groups; no valid membership is touched.
      await service.remove_member(
        staleMembership.groupId,
        staleMembership.userId,
      );

      if (action.type === "create") {
        const response = await service.create_group(
          action.name,
          action.description,
        );
        const created = mapCreatedGroup(response?.group ?? response);

        await refreshGroups();

        setStaleMembership(null);
        setPendingRepair(null);
        setError(null);

        if (created) {
          openGroup(created);
          return;
        }

        setError(
          "The group was created, but the server didn't return it. Open it from the group list.",
        );

        return;
      }

      await service.join_group(action.groupId);
      await refreshGroups();

      const rows = await service.get_my_groups();
      const joined = mapGroups(rows).find(
        (group) => group.id === action.groupId,
      );

      setStaleMembership(null);
      setPendingRepair(null);
      setError(null);

      if (joined) {
        openGroup(joined);
        return;
      }

      setGroupId("");
      setError(
        "You joined, but the server didn't list the group. Pull it up from the Groups section.",
      );
    } catch (repairFailure) {
      console.log("GROUP MEMBERSHIP REPAIR ERROR:", repairFailure);
      setRepairError(
        groupError(repairFailure, action.type === "create" ? "create" : "join"),
      );
    } finally {
      setRepairBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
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

        <Text style={styles.headerTitle}>Groups</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.title}>
          {mode === "create" ? "Create a group" : "Join a group"}
        </Text>

        <Text style={styles.subtitle}>
          {mode === "create"
            ? "Name your group now. Other people join with its group ID."
            : "Enter the ID a member shared with you."}
        </Text>

        <View style={styles.segment}>
          {(["create", "join"] as Mode[]).map((option) => {
            const active = mode === option;

            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={
                  option === "create" ? "Create group" : "Join group"
                }
                onPress={() => {
                  setMode(option);
                  setError(null);
                }}
                style={({ pressed }) => [
                  styles.segmentItem,
                  active && styles.segmentActive,
                  pressed && !active && styles.segmentPressed,
                ]}
              >
                <Text
                  style={[styles.segmentText, active && styles.segmentTextActive]}
                >
                  {option === "create" ? "Create" : "Join"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {existingGroup ? (
          <View style={styles.noticeCard}>
            <View style={styles.noticeIcon}>
              <Ionicons name="information-circle" size={20} color="#CD84EA" />
            </View>

            <View style={styles.noticeBody}>
              <Text style={styles.noticeTitle}>
                You&apos;re already in {existingGroup.name}
              </Text>

              <Text style={styles.noticeText}>
                This server keeps one group per account. Open your group, or
                leave it first to create or join another.
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open my group"
                onPress={() => openGroup(existingGroup)}
                style={({ pressed }) => [
                  styles.noticeButton,
                  pressed && styles.noticeButtonPressed,
                ]}
              >
                <Text style={styles.noticeButtonText}>Open group</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        ) : null}

        {mode === "create" ? (
          <>
            <Text style={styles.label}>Group name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(value) => {
                setName(value);
                setError(null);
              }}
              placeholder="e.g. Weekend plans"
              placeholderTextColor="#777887"
              maxLength={60}
              editable={!existingGroup && !submitting}
            />

            <Text style={styles.counter}>{name.length}/60</Text>

            <Text style={styles.label}>Description (optional)</Text>
            <TextInput
              style={[styles.input, styles.descriptionInput]}
              value={description}
              onChangeText={(value) => {
                setDescription(value);
                setError(null);
              }}
              placeholder="What is this group about?"
              placeholderTextColor="#777887"
              maxLength={200}
              multiline
              textAlignVertical="top"
              editable={!existingGroup && !submitting}
            />

            <Text style={styles.counter}>{description.length}/200</Text>

            <Text style={styles.help}>
              Group pictures, member invites and renaming aren&apos;t available
              on this server yet. After creating the group, share its ID from
              the group details so others can join.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.label}>Group ID</Text>
            <TextInput
              style={styles.input}
              value={groupId}
              onChangeText={(value) => {
                setGroupId(value);
                setError(null);
              }}
              placeholder="00000000-0000-0000-0000-000000000000"
              placeholderTextColor="#777887"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!existingGroup && !submitting}
            />

            <Text style={styles.help}>
              A member can find the ID on the group&apos;s details screen.
              Joining adds your account to the group.
            </Text>
          </>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            mode === "create" ? "Create group" : "Join group"
          }
          disabled={busy || Boolean(existingGroup)}
          onPress={mode === "create" ? createGroup : joinGroup}
          style={({ pressed }) => [
            styles.submitButton,
            (busy || Boolean(existingGroup)) && styles.submitDisabled,
            pressed && !busy && !existingGroup && styles.submitPressed,
          ]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name={mode === "create" ? "people" : "enter-outline"}
                size={19}
                color="#FFFFFF"
              />
              <Text style={styles.submitText}>
                {mode === "create" ? "Create group" : "Join group"}
              </Text>
            </>
          )}
        </Pressable>
      </ScrollView>

      <MembershipRepair
        visible={staleMembership !== null}
        action={pendingRepair?.type ?? "join"}
        busy={repairBusy}
        error={repairError}
        onConfirm={confirmRepair}
        onCancel={cancelRepair}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0C0B0F",
  },

  header: {
    paddingHorizontal: 15,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },

  backPressed: {
    backgroundColor: "#1A1920",
  },

  headerTitle: {
    marginLeft: 6,
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },

  content: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 60,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },

  subtitle: {
    marginTop: 6,
    marginBottom: 18,
    color: "#8B8A99",
    fontSize: 14,
    lineHeight: 20,
  },

  segment: {
    flexDirection: "row",
    padding: 4,
    marginBottom: 20,
    borderRadius: 16,
    backgroundColor: "#17161D",
    borderWidth: 1,
    borderColor: "#292732",
  },

  segmentItem: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  segmentActive: {
    backgroundColor: "#7627FF",
  },

  segmentPressed: {
    backgroundColor: "#211F29",
  },

  segmentText: {
    color: "#9997A3",
    fontSize: 14,
    fontWeight: "600",
  },

  segmentTextActive: {
    color: "#FFFFFF",
  },

  noticeCard: {
    flexDirection: "row",
    marginBottom: 20,
    padding: 16,
    borderRadius: 18,
    backgroundColor: "#17121F",
    borderWidth: 1,
    borderColor: "#3A2A50",
  },

  noticeIcon: {
    marginTop: 1,
    marginRight: 10,
  },

  noticeBody: {
    flex: 1,
  },

  noticeTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  noticeText: {
    marginTop: 5,
    color: "#A7A5B0",
    fontSize: 13,
    lineHeight: 19,
  },

  noticeButton: {
    alignSelf: "flex-start",
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#7627FF",
    flexDirection: "row",
    alignItems: "center",
  },

  noticeButtonPressed: {
    backgroundColor: "#5F1FD6",
  },

  noticeButtonText: {
    marginRight: 6,
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  label: {
    marginTop: 10,
    marginBottom: 8,
    color: "#C9C6D4",
    fontSize: 13,
    fontWeight: "600",
  },

  input: {
    minHeight: 52,
    paddingHorizontal: 15,
    paddingVertical: 12,
    color: "#FFFFFF",
    fontSize: 16,
    backgroundColor: "#1A1920",
    borderWidth: 1,
    borderColor: "#302E38",
    borderRadius: 15,
  },

  descriptionInput: {
    minHeight: 108,
  },

  counter: {
    marginTop: 6,
    marginBottom: 6,
    color: "#6F6C7B",
    fontSize: 11,
    textAlign: "right",
  },

  help: {
    marginTop: 14,
    marginBottom: 8,
    color: "#777887",
    fontSize: 12,
    lineHeight: 18,
  },

  error: {
    marginTop: 14,
    color: "#FF9A9A",
    fontSize: 13,
    lineHeight: 19,
  },

  submitButton: {
    minHeight: 54,
    marginTop: 20,
    borderRadius: 16,
    backgroundColor: "#7627FF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  submitPressed: {
    backgroundColor: "#5F1FD6",
    transform: [{ scale: 0.99 }],
  },

  submitDisabled: {
    opacity: 0.55,
  },

  submitText: {
    marginLeft: 8,
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
