import ConfirmDialog from "@/components/confirmdialog";
import { useUsers } from "@/contex/usercontex";
import { copyText } from "@/utils/clipboard";
import { formatMonthYear } from "@/utils/datetime";
import {
  canManageGroup,
  findMembership,
  Group,
  GroupMember,
  isOwnerRole,
  mapGroups,
  mapMembers,
  roleLabel,
  sortMembers,
} from "@/utils/groups";
import { getProfilePhotoUrl, mapUserRecord, UserProfile } from "@/utils/profile";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getStoredUsername, logOut } from "../../../../script/auth/session";
import Groups from "../../../../script/main/groups";
import Users from "../../../../script/main/users";

type ErrorKind = "auth" | "not_found" | "network" | null;

type PendingAction =
  | { type: "remove"; member: GroupMember }
  | { type: "leave" }
  | null;

function actionError(error: unknown): string {
  const status = (error as { status?: number })?.status;
  const detail = (error as { detail?: string | null })?.detail;

  if (status === 401) {
    return "Your session expired. Log in again.";
  }

  if (status === 400) {
    return detail || "The server rejected that request.";
  }

  if (status === 404) {
    return "This group no longer exists.";
  }

  return "Couldn't reach Telo. Check your connection and try again.";
}

export default function GroupDetailsPage() {
  const insets = useSafeAreaInsets();
  const { refreshGroups } = useUsers();

  const params = useLocalSearchParams<{
    group_id: string;
    name: string;
    description: string;
    profile_photo: string;
    created_by: string;
    created_at: string;
    rowid: string;
  }>();

  const groupId = typeof params.group_id === "string" ? params.group_id : "";

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});
  const [myRole, setMyRole] = useState<string | null>(null);
  const [myUsername, setMyUsername] = useState("");

  const [loading, setLoading] = useState(true);
  const [errorKind, setErrorKind] = useState<ErrorKind>(null);

  const [pending, setPending] = useState<PendingAction>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionErrorText, setActionErrorText] = useState<string | null>(null);

  const headerName =
    group?.name ||
    (typeof params.name === "string" && params.name) ||
    "Group";

  const headerPhoto =
    group?.photoUrl || getProfilePhotoUrl(params.profile_photo);

  const myMembership = useMemo(
    () => findMembership(members, myUsername),
    [members, myUsername],
  );

  const canManage = canManageGroup(myRole);

  const loadGroup = useCallback(async () => {
    if (!groupId) {
      setErrorKind("not_found");
      setLoading(false);

      return;
    }

    setLoading(true);
    setErrorKind(null);

    try {
      const username = (await getStoredUsername()) ?? "";
      setMyUsername(username);

      const service = new Groups();

      const [groupRows, memberRows] = await Promise.all([
        service.get_my_groups(),
        service.get_members(groupId),
      ]);

      const found = mapGroups(groupRows).find(
        (candidate) => candidate.id === groupId,
      );

      if (!found) {
        setGroup(null);
        setMembers([]);
        setErrorKind("not_found");

        return;
      }

      const mappedMembers = sortMembers(mapMembers(memberRows));

      setGroup(found);
      setMembers(mappedMembers);
      setMyRole(findMembership(mappedMembers, username)?.role ?? null);

      // Photos/bios come from the existing user directory; failures here should
      // not hide the group itself.
      try {
        const users = new Users();
        const userRows = await users.get_all_users();

        if (Array.isArray(userRows)) {
          const nextProfiles: Record<string, UserProfile> = {};

          for (const row of userRows) {
            const profile = mapUserRecord(row);

            if (profile) {
              nextProfiles[profile.username.toLowerCase()] = profile;
            }
          }

          setProfiles(nextProfiles);
        }
      } catch (profileError) {
        console.log("GROUP MEMBER PROFILES ERROR:", profileError);
      }
    } catch (loadError) {
      console.log("GROUP DETAILS ERROR:", loadError);

      const status = (loadError as { status?: number })?.status;

      setErrorKind(status === 401 ? "auth" : "network");
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useFocusEffect(
    useCallback(() => {
      loadGroup();
    }, [loadGroup]),
  );

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();

      return;
    }

    router.replace("/main_page/main");
  };

  const openMember = (member: GroupMember) => {
    router.push({
      pathname: "/main_page/userprofile",
      params: {
        username: member.username,
        profile_photo: profiles[member.username.toLowerCase()]?.photoUrl ?? "",
      },
    });
  };

  const requestRemove = (member: GroupMember) => {
    setActionErrorText(null);
    setPending({ type: "remove", member });
  };

  const requestLeave = () => {
    setActionErrorText(null);
    setPending({ type: "leave" });
  };

  const closeDialog = () => {
    if (actionBusy) {
      return;
    }

    setPending(null);
    setActionErrorText(null);
  };

  const confirmPending = async () => {
    if (!pending || !group || actionBusy) {
      return;
    }

    setActionBusy(true);
    setActionErrorText(null);

    try {
      const service = new Groups();

      if (pending.type === "remove") {
        await service.remove_member(group.id, pending.member.userId);
        setPending(null);
        await loadGroup();
        await refreshGroups();

        return;
      }

      if (!myMembership) {
        setActionErrorText("Your membership wasn't found. Reload the group.");
        return;
      }

      await service.remove_member(group.id, myMembership.userId);

      setPending(null);
      await refreshGroups();

      router.replace("/main_page/main");
    } catch (actionFailure) {
      console.log("GROUP ACTION ERROR:", actionFailure);
      setActionErrorText(actionError(actionFailure));
    } finally {
      setActionBusy(false);
    }
  };

  const dialogTitle =
    pending?.type === "remove"
      ? `Remove ${pending.member.username}?`
      : "Leave this group?";

  const dialogMessage =
    pending?.type === "remove"
      ? `${pending.member.username} will lose access to the group. Their messages stay in the conversation.`
      : isOwnerRole(myRole)
        ? "You're the owner. The group will be left without an owner, and you won't be able to reopen it. Its messages stay on the server."
        : "You'll stop receiving this group's messages. Its messages stay on the server.";

  const dialogConfirmLabel = pending?.type === "remove" ? "Remove" : "Leave";

  return (
    <View style={styles.container}>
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

        <Text style={styles.headerTitle}>Group info</Text>
      </View>

      {loading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator color="#A66CFF" />

          <Text style={styles.stateText}>Loading group…</Text>
        </View>
      ) : errorKind ? (
        <View style={styles.stateBox}>
          <Ionicons
            name={
              errorKind === "auth"
                ? "lock-closed-outline"
                : errorKind === "not_found"
                  ? "people-outline"
                  : "cloud-offline-outline"
            }
            size={30}
            color="#777887"
          />

          <Text style={styles.stateTitle}>
            {errorKind === "auth"
              ? "Session expired"
              : errorKind === "not_found"
                ? "Group unavailable"
                : "Couldn't load this group"}
          </Text>

          <Text style={styles.stateText}>
            {errorKind === "auth"
              ? "Log in again to see this group."
              : errorKind === "not_found"
                ? "You're not a member of this group, or it no longer exists."
                : "Check your connection and try again."}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={errorKind === "auth" ? "Log in again" : "Retry"}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryPressed,
            ]}
            onPress={errorKind === "auth" ? logOut : loadGroup}
          >
            <Text style={styles.retryText}>
              {errorKind === "auth" ? "Log in again" : "Try again"}
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.identity}>
            <View style={styles.avatar}>
              {headerPhoto ? (
                <Image source={{ uri: headerPhoto }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarLetter}>
                  {headerName.charAt(0).toUpperCase() || "G"}
                </Text>
              )}
            </View>

            <Text style={styles.name} numberOfLines={2}>
              {headerName}
            </Text>

            <Text style={styles.subtitle}>
              {members.length} {members.length === 1 ? "member" : "members"}
              {myRole ? ` · You're ${roleLabel(myRole).toLowerCase()}` : ""}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardLabel}>Description</Text>

            <Text
              style={[
                styles.description,
                !group?.description.trim() && styles.descriptionEmpty,
              ]}
            >
              {group?.description.trim() || "No description"}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Members</Text>

          <View style={styles.card}>
            {members.map((member, index) => {
              const profile = profiles[member.username.toLowerCase()];
              const photo = profile?.photoUrl ?? null;
              const isMe =
                member.username.toLowerCase() === myUsername.toLowerCase();

              // The backend has no role endpoint, so the client only offers
              // removal where it makes sense: owners can remove anyone but
              // themselves, admins only plain members.
              const showRemove =
                !isMe &&
                canManage &&
                (isOwnerRole(myRole)
                  ? true
                  : !canManageGroup(member.role));

              return (
                <View key={member.rowid}>
                  {index > 0 ? <View style={styles.separator} /> : null}

                  <View style={styles.memberRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`View ${member.username} profile`}
                      onPress={() => openMember(member)}
                      style={({ pressed }) => [
                        styles.memberMain,
                        pressed && styles.memberPressed,
                      ]}
                    >
                      <View style={styles.memberAvatar}>
                        {photo ? (
                          <Image
                            source={{ uri: photo }}
                            style={styles.memberAvatarImage}
                          />
                        ) : (
                          <Text style={styles.memberAvatarLetter}>
                            {member.username.charAt(0).toUpperCase()}
                          </Text>
                        )}
                      </View>

                      <View style={styles.memberInfo}>
                        <Text style={styles.memberName} numberOfLines={1}>
                          {member.username}
                          {isMe ? <Text style={styles.you}> (you)</Text> : null}
                        </Text>

                        <Text style={styles.memberMeta} numberOfLines={1}>
                          {member.joinedAt
                            ? `Joined ${formatMonthYear(member.joinedAt)}`
                            : "Member"}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.roleBadge,
                          isOwnerRole(member.role) && styles.ownerBadge,
                          canManageGroup(member.role) &&
                            !isOwnerRole(member.role) &&
                            styles.adminBadge,
                        ]}
                      >
                        <Text style={styles.roleText}>
                          {roleLabel(member.role)}
                        </Text>
                      </View>
                    </Pressable>

                    {showRemove ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${member.username}`}
                        hitSlop={6}
                        onPress={() => requestRemove(member)}
                        style={({ pressed }) => [
                          styles.removeButton,
                          pressed && styles.removePressed,
                        ]}
                      >
                        <Ionicons
                          name="person-remove-outline"
                          size={19}
                          color="#FF7A7A"
                        />
                      </Pressable>
                    ) : null}
                    {group && isOwnerRole(myRole) && !isOwnerRole(member.role) && !canManageGroup(member.role) ? (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Make ${member.username} an admin`} onPress={async () => {
                        try { await new Groups().add_admin(group.id, member.username); await loadGroup(); }
                        catch (error) { setActionErrorText(actionError(error)); }
                      }} style={styles.removeButton}><Text style={{color:"#CD84EA",fontSize:12}}>Make admin</Text></Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}

            {members.length === 0 ? (
              <Text style={styles.emptyText}>No members were returned.</Text>
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>Details</Text>

          <View style={styles.card}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Created by</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {group?.createdBy || "Unknown"}
              </Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Created</Text>
              <Text style={styles.detailValue}>
                {group?.createdAt
                  ? formatMonthYear(group.createdAt)
                  : "Unknown"}
              </Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.idRow}>
              <Text style={styles.detailLabel}>Group ID</Text>

              <View style={styles.groupIdRow}>
                <Text selectable style={styles.groupId}>
                  {group?.id}
                </Text>

                {group?.id ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Copy group ID"
                    hitSlop={8}
                    onPress={() => {
                      void copyText(group.id, "Group ID copied");
                    }}
                    style={({ pressed }) => [
                      styles.copyButton,
                      pressed && styles.copyPressed,
                    ]}
                  >
                    <Ionicons name="copy-outline" size={18} color="#CD84EA" />
                  </Pressable>
                ) : null}
              </View>

              <Text style={styles.idHelp}>
                Share this ID so someone can join from Groups → Join.
              </Text>
            </View>
          </View>

          <Text style={styles.serverNote}>
            This server doesn&apos;t support renaming groups, group pictures,
            inviting another account, changing roles, muting groups or safely
            disbanding groups, so those controls aren&apos;t shown.
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Leave group"
            onPress={requestLeave}
            style={({ pressed }) => [
              styles.leaveButton,
              pressed && styles.leavePressed,
            ]}
          >
            <Ionicons name="exit-outline" size={19} color="#FF9A9A" />
            <Text style={styles.leaveText}>Leave group</Text>
          </Pressable>

        </ScrollView>
      )}

      <ConfirmDialog
        visible={pending !== null}
        title={dialogTitle}
        message={dialogMessage}
        confirmLabel={dialogConfirmLabel}
        destructive
        busy={actionBusy}
        error={actionErrorText}
        onConfirm={confirmPending}
        onCancel={closeDialog}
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
    paddingHorizontal: 18,
    paddingBottom: 60,
  },

  identity: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 8,
  },

  avatar: {
    width: 92,
    height: 92,
    borderRadius: 30,
    backgroundColor: "#7627FF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: "#7627FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },

  avatarImage: {
    width: "100%",
    height: "100%",
  },

  avatarLetter: {
    color: "#FFFFFF",
    fontSize: 36,
    fontWeight: "800",
  },

  name: {
    marginTop: 14,
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
  },

  subtitle: {
    marginTop: 5,
    color: "#8B8A99",
    fontSize: 13,
  },

  card: {
    marginTop: 14,
    paddingHorizontal: 16,
    backgroundColor: "#15141A",
    borderWidth: 1,
    borderColor: "#292332",
    borderRadius: 18,
    overflow: "hidden",
  },

  cardLabel: {
    marginTop: 14,
    color: "#8B8A99",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },

  description: {
    paddingTop: 8,
    paddingBottom: 16,
    color: "#E6E3EC",
    fontSize: 15,
    lineHeight: 22,
  },

  descriptionEmpty: {
    color: "#6F6C7B",
    fontStyle: "italic",
  },

  sectionTitle: {
    marginTop: 22,
    marginBottom: -2,
    marginHorizontal: 4,
    color: "#8B8A99",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },

  memberRow: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
  },

  memberMain: {
    flex: 1,
    minHeight: 70,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  memberPressed: {
    opacity: 0.7,
  },

  memberAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#2A2434",
    borderWidth: 1,
    borderColor: "#4A3068",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  memberAvatarImage: {
    width: "100%",
    height: "100%",
  },

  memberAvatarLetter: {
    color: "#CD84EA",
    fontSize: 17,
    fontWeight: "700",
  },

  memberInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },

  memberName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },

  you: {
    color: "#8B8A99",
    fontWeight: "400",
  },

  memberMeta: {
    marginTop: 3,
    color: "#777887",
    fontSize: 11,
  },

  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: "#232129",
    borderWidth: 1,
    borderColor: "#33303D",
  },

  ownerBadge: {
    backgroundColor: "#2B1D3D",
    borderColor: "#5B3A80",
  },

  adminBadge: {
    backgroundColor: "#1E243A",
    borderColor: "#3B4A78",
  },

  roleText: {
    color: "#C9C6D4",
    fontSize: 10,
    fontWeight: "700",
  },

  removeButton: {
    width: 38,
    height: 38,
    marginLeft: 6,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },

  removePressed: {
    backgroundColor: "#2A1B1E",
  },

  separator: {
    height: 1,
    backgroundColor: "#27242F",
  },

  detailRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  detailLabel: {
    color: "#8B8A99",
    fontSize: 13,
  },

  detailValue: {
    maxWidth: "62%",
    color: "#E6E3EC",
    fontSize: 14,
    fontWeight: "500",
  },

  idRow: {
    paddingVertical: 14,
  },

  groupIdRow: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
  },

  groupId: {
    flex: 1,
    color: "#CD84EA",
    fontSize: 12,
    lineHeight: 18,
  },

  copyButton: {
    width: 34,
    height: 34,
    marginLeft: 10,
    borderRadius: 17,
    backgroundColor: "#232129",
    alignItems: "center",
    justifyContent: "center",
  },

  copyPressed: {
    backgroundColor: "#2E2B37",
  },

  idHelp: {
    marginTop: 7,
    color: "#777887",
    fontSize: 11,
    lineHeight: 16,
  },

  emptyText: {
    paddingVertical: 18,
    color: "#777887",
    fontSize: 13,
    textAlign: "center",
  },

  serverNote: {
    marginTop: 18,
    marginHorizontal: 4,
    color: "#6F6C7B",
    fontSize: 11,
    lineHeight: 17,
  },

  leaveButton: {
    minHeight: 52,
    marginTop: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#4A2A30",
    backgroundColor: "#1A1114",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  leavePressed: {
    backgroundColor: "#241519",
  },

  leaveText: {
    marginLeft: 8,
    color: "#FF9A9A",
    fontSize: 15,
    fontWeight: "600",
  },

  stateBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    paddingBottom: 60,
  },

  stateTitle: {
    marginTop: 14,
    marginBottom: 6,
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },

  stateText: {
    marginTop: 8,
    color: "#777887",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },

  retryButton: {
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 15,
    backgroundColor: "#7627FF",
  },

  retryPressed: {
    backgroundColor: "#5F1FD6",
  },

  retryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
