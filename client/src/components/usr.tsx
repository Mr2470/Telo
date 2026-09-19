import { router } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
type UsrProps = {
  profile_photo: string | null;
  name: string;
  onLongPress: () => void;
};

export default function Usr({ profile_photo, name, onLongPress }: UsrProps) {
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
        <View style={styles.box1}></View>
        <View style={styles.box2}>
          <Text style={styles.usr_label}>{name}</Text>
        </View>
        <View style={styles.box3}></View>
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
    flex: 1,
  },
  box2: {
    flex: 4,
  },
  box3: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  usr_label: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
  },
  header: {
    padding: 10,
    height: 200,
    alignItems: "center",
  },
  labelContainer: {},
  label: {
    marginTop: 35,
    color: "white",
    fontSize: 30,
    fontWeight: "bold",
  },
  Input: {
    width: 250,
    borderWidth: 2,
  },
  searchButton: {
    marginTop: 45,
    height: 45,
    width: "90%",
    backgroundColor: "#292932",
    borderRadius: 25,

    flexDirection: "row",
    alignItems: "center",

    paddingHorizontal: 14,
  },

  placeholder: {
    marginLeft: 10,
    color: "#626572",
    fontSize: 16,
  },
  body: {
    flex: 1,
    borderTopWidth: 2,
    borderColor: "white",
  },
});
