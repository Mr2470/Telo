import {
  SettingsRow,
  SettingsSection,
  SettingsSwitchRow,
} from "@/components/settingsrow";
import { useSettings } from "@/contex/settingscontex";
import { findUserProfile, UserProfile } from "@/utils/profile";
import { formatMonthYear } from "@/utils/datetime";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { getStoredUsername, logOut } from "../../../../script/auth/session";
import Users from "../../../../script/main/users";

const APP_VERSION = Constants.expoConfig?.version ?? "unknown";

export default function Settings() {
  const { settings, loading: settingsLoading, updateSetting } = useSettings();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);

  const loadAccount = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(false);

    try {
      const username = await getStoredUsername();

      if (!username) {
        throw new Error("NO USERNAME");
      }

      const users = new Users();
      const rows = await users.get_all_users();
      const found = findUserProfile(rows, username);

      if (!found) {
        throw new Error("PROFILE NOT FOUND");
      }

      setProfile(found);
    } catch (error) {
      console.log("SETTINGS ACCOUNT LOAD ERROR:", error);
      setProfileError(true);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  const changeSetting = async (
    key: "readReceipts" | "vibrateOnSend",
    value: boolean,
  ) => {
    try {
      await updateSetting(key, value);
    } catch (error) {
      console.log("SETTINGS SAVE ERROR:", error);

      Alert.alert(
        "Couldn't save setting",
        "Your preference was not saved. Please try again.",
      );
    }
  };

  /** Returns to the profile tab, also when this screen was opened directly. */
  const goBack = () => {
    if (router.canGoBack()) {
      router.back();

      return;
    }

    router.replace("/profile_page/profile");
  };

  const confirmLogout = () => {
    Alert.alert("Log out", "Are you sure you want to log out of Telo?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          try {
            await logOut();
          } catch (error) {
            console.log("LOGOUT ERROR:", error);

            Alert.alert("Error", "Could not log out. Please try again.");
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.backButtonPressed,
          ]}
          onPress={goBack}
        >
          <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <SettingsSection title="Account">
          <SettingsRow
            icon="person-outline"
            label="Profile & bio"
            description="Photo, name and bio"
            onPress={goBack}
          />

          <SettingsRow
            icon="at-outline"
            label="Username"
            value={profile ? `@${profile.username}` : undefined}
            loading={profileLoading}
          />

          <SettingsRow
            icon="mail-outline"
            label="Email"
            value={profile?.email ?? undefined}
            loading={profileLoading}
          />

          <SettingsRow
            icon="calendar-outline"
            label="Member since"
            value={profile?.createdAt ? formatMonthYear(profile.createdAt) : undefined}
            loading={profileLoading}
          />

          {profileError && !profileLoading ? (
            <SettingsRow
              icon="refresh-outline"
              label="Couldn't load account info"
              description="Tap to try again"
              onPress={loadAccount}
            />
          ) : null}
        </SettingsSection>

        <SettingsSection title="Messaging">
          <SettingsSwitchRow
            icon="checkmark-done-outline"
            label="Read receipts"
            description="Let others know when you've read their messages. Turning this off stops Telo from sending read updates for this device."
            value={settings.readReceipts}
            disabled={settingsLoading}
            onValueChange={(next) => changeSetting("readReceipts", next)}
          />

          <SettingsSwitchRow
            icon="pulse-outline"
            label="Vibrate on send"
            description="Your device vibrates when a message is sent."
            value={settings.vibrateOnSend}
            disabled={settingsLoading}
            onValueChange={(next) => changeSetting("vibrateOnSend", next)}
          />
        </SettingsSection>

        <SettingsSection title="About">
          <SettingsRow
            icon="information-circle-outline"
            label="About Telo"
            value={`v${APP_VERSION}`}
          />
        </SettingsSection>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log out"
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.logoutPressed,
          ]}
          onPress={confirmLogout}
        >
          <Ionicons name="log-out-outline" size={22} color="#FF5C5C" />

          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>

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
    paddingTop: 4,
    paddingBottom: 40,
  },

  logoutButton: {
    height: 56,
    marginHorizontal: 18,
    marginTop: 26,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#51272C",
    backgroundColor: "#1A1114",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  logoutPressed: {
    opacity: 0.7,
  },

  logoutText: {
    marginLeft: 9,
    color: "#FF5C5C",
    fontSize: 16,
    fontWeight: "600",
  },

  footer: {
    height: 60,
  },
});
