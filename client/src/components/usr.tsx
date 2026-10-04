import { useFonts } from "expo-font";
import { router } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
type UsrProps = {
  profile_photo: string | null;
  name: string;
  onLongPress: () => void;
};

const API_URL = "http://194.48.198.64:8080";

export default function Usr({ profile_photo, name, onLongPress }: UsrProps) {
  const photoUrl = profile_photo ? `${API_URL}${profile_photo}` : null;
  const [fontLoaded] = useFonts({
    gothic: require("../../assets/fonts/font1.ttf"),
  });

  if (!fontLoaded) return null;
  return (
    <Pressable
      onLongPress={onLongPress}
      onPress={() =>
        router.push({
          pathname: "/main_page/chatpage",
          params: {
            username: name,
            profile_photo: profile_photo ?? "",
          },
        })
      }
    >
      <View style={styles.containerP}>
        <View style={styles.box1}>
          {photoUrl ? (
            <Image source={{ uri: photoUrl }} style={styles.profilePhoto} />
          ) : (
            <View style={styles.defaultPhoto}>
              <Text style={styles.defaultPhotoText}>
                {name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.box2}>
          <Text style={styles.usr_label}>{name}</Text>
          {name === "mr2470" && (
            <Text style={styles.a}>THE ALPHA & THE OMEGA</Text>
          )}
        </View>

        <View style={styles.box3}></View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  containerP: {
    backgroundColor: "#17151D",
    marginTop: 10,
    marginBottom: 5,
    height: 80,
    flexDirection: "row",
    overflow: "hidden",
    borderRadius: 14,
    elevation: 5,
    shadowColor: "#8A3FFC",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  box1: {
    flex: 2,
    justifyContent: "center",
    alignItems: "center",
  },

  box2: {
    flex: 4,
    alignItems: "flex-start",
  },

  box3: {
    flex: 1,
  },

  profilePhoto: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },

  defaultPhoto: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#241D2D",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#7135A8",
  },
  a: {
    fontFamily: "gothic",
    color: "#FF2BD6",
    fontSize: 13,
    letterSpacing: 1.2,
    marginLeft: 6,
    marginTop: 4,
    textShadowColor: "#FF00E5",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  defaultPhotoText: {
    color: "#A66CFF",
    fontSize: 22,
    fontWeight: "bold",
  },

  usr_label: {
    marginTop: 10,
    // flex: 2,
    fontSize: 19,
    fontWeight: "600",
    color: "#F5F2FA",
    marginLeft: 5,
  },
});
