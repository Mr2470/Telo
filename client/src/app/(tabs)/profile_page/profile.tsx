import ConfirmDialog from "@/components/confirmdialog";
import { SettingsRow, SettingsSection } from "@/components/settingsrow";
import { API_URL } from "@/utils/api";
import { formatMonthYear } from "@/utils/datetime";
import { findUserProfile, getProfilePhotoUrl } from "@/utils/profile";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { fetch as expoFetch } from "expo/fetch";
import React, { useCallback, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { getStoredUsername, logOut } from "../../../../script/auth/session";
import Users from "../../../../script/main/users";

export default function Profile() {
  const insets = useSafeAreaInsets();

  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);

  const [usernameModal, setUsernameModal] = useState(false);
  const [bioModal, setBioModal] = useState(false);

  const [newUsername, setNewUsername] = useState("");
  const [newBio, setNewBio] = useState("");

  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const photoUrl = getProfilePhotoUrl(profilePhoto);

  const loadProfilePhoto = useCallback(async (storedUsername: string) => {
    try {
      const normalizedUsername = storedUsername.trim().toLowerCase();

      console.log("GETTING PROFILE PHOTO FOR:", normalizedUsername);

      const response = await fetch(
        `${API_URL}/profile-photos?username=${encodeURIComponent(
          normalizedUsername,
        )}`,
      );

      console.log("PROFILE PHOTO STATUS:", response.status);

      if (!response.ok) {
        console.log("FAILED TO GET PROFILE PHOTO:", response.status);

        setProfilePhoto(null);

        return;
      }

      const data = await response.json();

      console.log("PROFILE PHOTO RESPONSE:", data);
      if (!Array.isArray(data) || data.length === 0) {
        console.log("NO PROFILE PHOTO FOUND");

        setProfilePhoto(null);

        return;
      }

      const photoPath = data[0];

      if (
        !photoPath ||
        typeof photoPath !== "string" ||
        photoPath.trim() === "" ||
        photoPath.trim().toLowerCase() === "null"
      ) {
        console.log("NO PROFILE PHOTO FOUND");

        setProfilePhoto(null);

        return;
      }

      console.log("PROFILE PHOTO PATH:", photoPath);

      const url = getProfilePhotoUrl(photoPath);

      console.log("PROFILE PHOTO URL:", url);

      setProfilePhoto(photoPath);
    } catch (error) {
      console.log("PROFILE PHOTO ERROR:", error);

      setProfilePhoto(null);
    }
  }, []);
  /**
   * Reads the signed-in user's profile (bio, photo, join date) from the
   * backend. Falls back to the profile-photo endpoint when /users fails.
   */
  const loadAccount = useCallback(async (storedUsername: string) => {
    try {
      const users = new Users();
      const rows = await users.get_all_users();
      const found = findUserProfile(rows, storedUsername);

      if (found) {
        setBio(found.bio);
        setCreatedAt(found.createdAt);
        setProfilePhoto(found.photoUrl);

        return;
      }
    } catch (error) {
      console.log("PROFILE LOAD ERROR:", error);
    }

    await loadProfilePhoto(storedUsername);
  }, [loadProfilePhoto]);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const storedUsername = await AsyncStorage.getItem("username");

        console.log("STORED USERNAME:", storedUsername);

        if (!storedUsername) {
          console.log("NO USERNAME IN ASYNC STORAGE");
          return;
        }

        const normalizedUsername = storedUsername.trim().toLowerCase();

        setUsername(normalizedUsername);
        setNewUsername(normalizedUsername);

        await loadAccount(normalizedUsername);
      } catch (error) {
        console.log("PROFILE LOAD ERROR:", error);
      }
    };

    loadProfile();
  }, [loadAccount]);
  const uploadProfilePicture = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow access to your photos to change your profile picture.",
        );

        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];

      console.log("SELECTED IMAGE:", asset);

      if (!asset.uri) {
        Alert.alert("Error", "Could not read the selected image.");

        return;
      }

      setUploadingPhoto(true);
      const file = new File(asset.uri);
      console.log("FILE URI:", file.uri);
      console.log("FILE NAME:", file.name);
      console.log("FILE TYPE:", file.type);
      const formData = new FormData();
      formData.append("file", file as any);
      console.log("UPLOADING TO:", `${API_URL}/upload-profile-photo`);
      const accessToken = await AsyncStorage.getItem("access_token");

      if (!accessToken) {
        Alert.alert("Error", "You are not logged in.");

        return;
      }

      const response = await expoFetch(`${API_URL}/upload-profile-photo`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      });

      console.log("UPLOAD STATUS:", response.status);

      const responseText = await response.text();

      console.log("UPLOAD RESPONSE:", responseText);

      if (!response.ok) {
        Alert.alert(
          "Upload failed",
          `Server returned ${response.status}\n\n${responseText}`,
        );

        return;
      }

      let uploadData: any;

      try {
        uploadData = JSON.parse(responseText);
      } catch {
        uploadData = null;
      }

      console.log("UPLOAD DATA:", uploadData);

      if (uploadData?.url) {
        console.log("UPLOADED PHOTO URL:", uploadData.url);
        setProfilePhoto(uploadData.url);
      } else {
        const storedUsername = await AsyncStorage.getItem("username");

        if (storedUsername) {
          await loadProfilePhoto(storedUsername);
        }
      }
      const storedUsername = await AsyncStorage.getItem("username");

      if (storedUsername) {
        await loadProfilePhoto(storedUsername);
      }

      Alert.alert("Success", "Profile picture updated.");
    } catch (error) {
      console.log("UPLOAD ERROR:", error);

      Alert.alert(
        "Upload error",
        error instanceof Error ? error.message : "Could not upload image.",
      );
    } finally {
      setUploadingPhoto(false);
    }
  };
  const saveUsername = async () => {
    if (!newUsername.trim()) {
      Alert.alert("Username required", "Please enter a username.");
      return;
    }

    setSaving(true);

    try {
      const cleanedUsername = newUsername.trim().toLowerCase();
      await new Users().update_username(cleanedUsername);
      await AsyncStorage.setItem("username", cleanedUsername);

      setUsername(cleanedUsername);
      setNewUsername(cleanedUsername);

      setUsernameModal(false);

      await loadProfilePhoto(cleanedUsername);
    } catch (error) {
      console.log("USERNAME SAVE ERROR:", error);

      Alert.alert("Error", "Could not update username.");
    } finally {
      setSaving(false);
    }
  };
  const saveBio = async () => {
    if (saving) {
      return;
    }

    const cleanedBio = newBio.trim();

    if (!cleanedBio) {
      setBioError(
        "Write something for your bio, or cancel to keep the current one.",
      );

      return;
    }

    // The backend takes the bio in the URL path, so a slash cannot be sent.
    if (cleanedBio.includes("/")) {
      setBioError('Bios can\'t contain the "/" character.');

      return;
    }

    setBioError(null);
    setSaving(true);

    try {
      const users = new Users();

      await users.update_bio(cleanedBio);

      setBio(cleanedBio);
      setBioModal(false);

      // Re-read the stored value so the UI shows what the server saved.
      const storedUsername = await getStoredUsername();

      if (storedUsername) {
        const rows = await users.get_all_users();
        const found = findUserProfile(rows, storedUsername);

        if (found) {
          setBio(found.bio);
        }
      }

    } catch (error) {
      console.log("BIO SAVE ERROR:", error);

      const status = (error as { status?: number })?.status;

      // /users/biography is declared without a leading slash on the server, so
      // the route is unreachable until that is fixed. Say so instead of
      // pretending the update worked.
      const message =
        status === 401
          ? "Your session expired. Please log in again."
          : status === 404
            ? "Bio editing isn't available on this server yet. Your bio wasn't changed."
            : "The server rejected the change. Your bio wasn't updated.";

      setBioError(message);
    } finally {
      setSaving(false);
    }
  };

  const logout = () => {
    setLogoutError(null);
    setLogoutVisible(true);
  };

  const doLogout = async () => {
    setLoggingOut(true);
    setLogoutError(null);

    try {
      await logOut();
    } catch (error) {
      console.log("LOGOUT ERROR:", error);
      setLogoutError("Could not log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: insets.top },
          ]}
        >
          <View style={styles.profileSection}>
            <Pressable
              style={styles.profileImageContainer}
              onPress={uploadProfilePicture}
              disabled={uploadingPhoto}
            >
              {photoUrl ? (
                <Image
                  source={{ uri: photoUrl }}
                  style={styles.profileImage}
                  onError={(event) => {
                    console.log(
                      "PROFILE IMAGE ERROR:",
                      event.nativeEvent.error,
                    );

                    console.log("PROFILE IMAGE URL:", photoUrl);
                    setProfilePhoto(null);
                  }}
                />
              ) : (
                <View style={styles.defaultProfile}>
                  <Ionicons name="person" size={70} color="#777887" />
                </View>
              )}

              <View style={styles.cameraButton}>
                <Ionicons
                  name={uploadingPhoto ? "cloud-upload" : "camera"}
                  size={18}
                  color="white"
                />
              </View>
            </Pressable>

            <Text style={styles.username}>{username}</Text>

            <Text style={styles.handle}>@{username}</Text>

            {createdAt ? (
              <Text style={styles.joined}>
                Joined {formatMonthYear(createdAt)}
              </Text>
            ) : null}

            <Pressable
              style={styles.changePhotoButton}
              onPress={uploadProfilePicture}
              disabled={uploadingPhoto}
            >
              <Ionicons name="image-outline" size={18} color="#A66CFF" />

              <Text style={styles.changePhotoText}>
                {uploadingPhoto ? "Uploading..." : "Change Profile Picture"}
              </Text>
            </Pressable>
          </View>

          {/* BIO */}

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleContainer}>
                <Ionicons name="person-outline" size={20} color="#A66CFF" />

                <Text style={styles.cardTitle}>Bio</Text>
              </View>

              <Pressable
                onPress={() => {
                  setNewBio(bio);
                  setBioError(null);
                  setBioModal(true);
                }}
              >
                <Text style={styles.editText}>Edit</Text>
              </Pressable>
            </View>

            <Text style={styles.bio}>{bio || "No bio yet."}</Text>
          </View>

          {/* USERNAME */}

          {/* <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleContainer}>
                <Ionicons name="at-outline" size={20} color="#A66CFF" />

                <Text style={styles.cardTitle}>Username</Text>
              </View>

              <Pressable
                onPress={() => {
                  setNewUsername(username);
                  setUsernameModal(true);
                }}
              >
                <Text style={styles.editText}>Change</Text>
              </Pressable>
            </View>

            <Text style={styles.valueText}>@{username}</Text>
          </View> */}

          <SettingsSection>
            <SettingsRow
              icon="settings-outline"
              label="Settings"
              description="Account, messaging and about"
              onPress={() => router.push("/profile_page/settings")}
            />
          </SettingsSection>

          <Pressable
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.logoutPressed,
            ]}
            onPress={logout}
          >
            <Ionicons name="log-out-outline" size={22} color="#FF5C5C" />

            <Text style={styles.logoutText}>Log Out</Text>
          </Pressable>

          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        visible={usernameModal}
        transparent
        animationType="fade"
        onRequestClose={() => setUsernameModal(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Change Username</Text>

            <TextInput
              value={newUsername}
              onChangeText={setNewUsername}
              placeholder="Username"
              placeholderTextColor="#777887"
              autoCapitalize="none"
              style={styles.input}
            />

            <Pressable
              style={styles.saveButton}
              onPress={saveUsername}
              disabled={saving}
            >
              <Text style={styles.saveText}>
                {saving ? "Saving..." : "Save Username"}
              </Text>
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={() => setUsernameModal(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={bioModal}
        transparent
        animationType="fade"
        onRequestClose={() => setBioModal(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Edit Bio</Text>

            <TextInput
              value={newBio}
              onChangeText={setNewBio}
              placeholder="Write something about yourself..."
              placeholderTextColor="#777887"
              multiline
              maxLength={160}
              textAlignVertical="top"
              style={[styles.input, styles.bioInput]}
            />

            <Text style={styles.characterCount}>{newBio.length}/160</Text>

            {bioError ? <Text style={styles.bioError}>{bioError}</Text> : null}

            <Pressable
              style={styles.saveButton}
              onPress={saveBio}
              disabled={saving}
            >
              <Text style={styles.saveText}>
                {saving ? "Saving..." : "Save Bio"}
              </Text>
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={() => setBioModal(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={logoutVisible}
        title="Log out of Telo?"
        message="You'll need to sign in again to see your messages."
        confirmLabel="Log out"
        destructive
        busy={loggingOut}
        error={logoutError}
        onConfirm={doLogout}
        onCancel={() => {
          if (!loggingOut) {
            setLogoutVisible(false);
          }
        }}
      />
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
    maxWidth: 620,
    alignSelf: "center",
    paddingBottom: 20,
  },

  logoContainer: {
    height: 125,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 15,
  },

  logo: {
    width: 150,
    height: 150,
  },

  profileSection: {
    // justifyContent: "flex-start",
    alignItems: "center",
    marginTop: 40,
    paddingTop: 10,
    paddingBottom: 25,
  },

  profileImageContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: "#8A3FFC",
    padding: 3,

    shadowColor: "#8A3FFC",
    shadowOpacity: 0.8,
    shadowRadius: 12,

    shadowOffset: {
      width: 0,
      height: 0,
    },

    elevation: 10,
  },

  profileImage: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
  },

  defaultProfile: {
    flex: 1,
    borderRadius: 60,
    backgroundColor: "#292932",
    alignItems: "center",
    justifyContent: "center",
  },

  cameraButton: {
    position: "absolute",
    right: -3,
    bottom: -3,

    width: 36,
    height: 36,
    borderRadius: 18,

    backgroundColor: "#7627FF",

    alignItems: "center",
    justifyContent: "center",

    borderWidth: 3,
    borderColor: "#0C0B0F",
  },

  username: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "700",
    marginTop: 14,
  },

  handle: {
    color: "#777887",
    fontSize: 15,
    marginTop: 3,
  },

  joined: {
    color: "#5F5D68",
    fontSize: 12,
    marginTop: 5,
  },

  changePhotoButton: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 15,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#17151E",
    borderWidth: 1,
    borderColor: "#3B245A",
  },

  changePhotoText: {
    color: "#A66CFF",
    marginLeft: 7,
    fontSize: 14,
    fontWeight: "600",
  },

  card: {
    marginHorizontal: 18,
    marginBottom: 12,
    padding: 18,
    backgroundColor: "#15141A",
    borderWidth: 1,
    borderColor: "#292332",
    borderRadius: 18,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  cardTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  cardTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "600",
    marginLeft: 10,
  },

  editText: {
    color: "#A66CFF",
    fontSize: 14,
    fontWeight: "600",
  },

  bio: {
    color: "#A7A5B0",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 14,
  },

  valueText: {
    color: "#A7A5B0",
    fontSize: 15,
    marginTop: 12,
  },

  logoutButton: {
    marginHorizontal: 18,
    marginTop: 18,
    marginBottom: 70,
    height: 56,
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
    color: "#FF5C5C",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 9,
  },

  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },

  modal: {
    width: "100%",
    backgroundColor: "#292932",
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: "#403B4B",
  },

  modalTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 20,
  },

  input: {
    height: 52,
    backgroundColor: "#1C1B22",
    borderWidth: 1,
    borderColor: "#45414F",
    borderRadius: 13,
    paddingHorizontal: 15,
    color: "#FFFFFF",
    fontSize: 16,
  },

  bioInput: {
    height: 130,
    paddingTop: 15,
    paddingBottom: 15,
  },

  characterCount: {
    color: "#777887",
    textAlign: "right",
    marginTop: 7,
    fontSize: 12,
  },

  bioError: {
    marginTop: 6,
    color: "#FF9A9A",
    fontSize: 12,
    lineHeight: 17,
  },

  saveButton: {
    height: 52,
    marginTop: 18,
    backgroundColor: "#7627FF",
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  saveText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },

  cancelButton: {
    height: 45,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelText: {
    color: "#9997A3",
    fontSize: 15,
  },

  bottomNav: {
    height: 82,
    borderTopWidth: 1,
    borderColor: "#29282F",
    backgroundColor: "#09090C",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },

  navItem: {
    width: 120,
    alignItems: "center",
    justifyContent: "center",
  },

  navText: {
    color: "#FFFFFF",
    fontSize: 12,
    marginTop: 3,
  },

  navTextActive: {
    color: "#A66CFF",
    fontSize: 12,
    marginTop: 3,
    fontWeight: "600",
  },
});
