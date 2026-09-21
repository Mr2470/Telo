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
        </View>

        <View style={styles.box3} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  containerP: {
    marginTop: 30,
    height: 70,
    flexDirection: "row",
    overflow: "hidden",
  },

  box1: {
    flex: 2,
    justifyContent: "center",
    alignItems: "center",
  },

  box2: {
    flex: 4,
  },

  box3: {
    flex: 1,
  },

  profilePhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },

  defaultPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#282830",
    justifyContent: "center",
    alignItems: "center",
  },

  defaultPhotoText: {
    color: "#CD84EA",
    fontSize: 22,
    fontWeight: "bold",
  },

  usr_label: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
    marginLeft: 5,
    marginTop: 4,
  },
});
