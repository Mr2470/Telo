import { SettingsRow, SettingsSection } from "@/components/settingsrow";
import { formatMonthYear } from "@/utils/datetime";
import { findUserProfile, getProfilePhotoUrl, UserProfile } from "@/utils/profile";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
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
import Users from "../../../../script/main/users";

export default function UserProfilePage() {
  const insets = useSafeAreaInsets();

  const { username, profile_photo } = useLocalSearchParams<{
    username: string;
    profile_photo: string;
  }>();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // The photo passed from the chat header keeps the avatar stable while the
  // profile request is in flight.
  const paramPhotoUrl = getProfilePhotoUrl(profile_photo);
  const photoUrl = profile?.photoUrl ?? paramPhotoUrl;
  const displayName = profile?.username ?? username ?? "Unknown user";
  const bio = profile?.bio?.trim() ?? "";

  /** Returns to the conversation that opened this screen. */
  const goBack = () => {
    if (router.canGoBack()) {
      router.back();

      return;
    }

    router.replace("/main_page/main");
  };

  const loadProfile = useCallback(async () => {
    if (!username) {
      setLoading(false);
      setFailed(true);

      return;
    }

    setLoading(true);
    setFailed(false);

    try {
      const users = new Users();
      const rows = await users.get_all_users();
      const found = findUserProfile(rows, username);

      if (!found) {
        setFailed(true);
        setProfile(null);

        return;
      }

      setProfile(found);
    } catch (error) {
      console.log("USER PROFILE LOAD ERROR:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    // Deferred so no state is set synchronously inside the effect body.
    Promise.resolve().then(() => {
      loadProfile();
    });
  }, [loadProfile]);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { height: 100 + insets.top, paddingTop: insets.top },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to conversation"
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.backButtonPressed,
          ]}
          onPress={goBack}
        >
          <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.identity}>
          <View style={styles.avatar}>
            {photoUrl ? (
              <Image source={{ uri: photoUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarLetter}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>

          <Text style={styles.name} numberOfLines={2}>
            {displayName}
          </Text>

          {profile ? (
            <Text style={styles.handle} numberOfLines={1}>
              @{profile.username}
            </Text>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.statusBox}>
            <ActivityIndicator color="#A66CFF" />
            <Text style={styles.statusText}>Loading profile…</Text>
          </View>
        ) : failed ? (
          <View style={styles.statusBox}>
            <Ionicons name="cloud-offline-outline" size={22} color="#777887" />

            <Text style={styles.statusText}>
              Couldn&apos;t load this profile.
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading profile"
              style={({ pressed }) => [
                styles.retryButton,
                pressed && styles.retryPressed,
              ]}
              onPress={loadProfile}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="person-outline" size={20} color="#A66CFF" />

            <Text style={styles.cardTitle}>Bio</Text>
          </View>

          {bio ? (
            <Text style={styles.bio}>{bio}</Text>
          ) : (
            <Text style={styles.bioEmpty}>
              {loading
                ? "Loading…"
                : failed
                  ? "Bio unavailable."
                  : "No bio yet."}
            </Text>
          )}
        </View>

        {profile ? (
          <SettingsSection title="Account">
            <SettingsRow
              icon="at-outline"
              label="Username"
              value={`@${profile.username}`}
            />

            {profile.createdAt ? (
              <SettingsRow
                icon="calendar-outline"
                label="Joined Telo"
                value={formatMonthYear(profile.createdAt)}
              />
            ) : null}
          </SettingsSection>
        ) : null}

        <View style={styles.footer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0C0B0F",
  },

  header: {
    height: 100,
    paddingHorizontal: 15,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "#0C0B0F",
    borderBottomWidth: 1,
    borderBottomColor: "#292932",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },

  backButtonPressed: {
    backgroundColor: "#1A1920",
  },

  headerTitle: {
    marginBottom: 10,
    marginLeft: 6,
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },

  content: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingBottom: 40,
  },

  identity: {
    alignItems: "center",
    marginTop: 32,
    paddingHorizontal: 24,
  },

  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    borderColor: "#8A3FFC",
    backgroundColor: "#292932",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  avatarImage: {
    width: "100%",
    height: "100%",
  },

  avatarLetter: {
    color: "#CD84EA",
    fontSize: 38,
    fontWeight: "700",
  },

  name: {
    marginTop: 14,
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },

  handle: {
    marginTop: 4,
    color: "#777887",
    fontSize: 14,
  },

  statusBox: {
    alignItems: "center",
    marginHorizontal: 18,
    marginTop: 24,
    padding: 18,
    backgroundColor: "#15141A",
    borderWidth: 1,
    borderColor: "#292332",
    borderRadius: 18,
  },

  statusText: {
    marginTop: 10,
    color: "#A7A5B0",
    fontSize: 14,
    textAlign: "center",
  },

  retryButton: {
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 14,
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

  card: {
    marginHorizontal: 18,
    marginTop: 24,
    padding: 18,
    backgroundColor: "#15141A",
    borderWidth: 1,
    borderColor: "#292332",
    borderRadius: 18,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  cardTitle: {
    marginLeft: 10,
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "600",
  },

  bio: {
    marginTop: 14,
    color: "#A7A5B0",
    fontSize: 15,
    lineHeight: 22,
  },

  bioEmpty: {
    marginTop: 14,
    color: "#777887",
    fontSize: 15,
    fontStyle: "italic",
  },

  footer: {
    height: 60,
  },
});
