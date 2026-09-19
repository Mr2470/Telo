import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

export default function search() {
  const [search, setSearch] = useState("");

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={20} color="#626572" />

        <TextInput
          style={styles.input}
          placeholder="Search"
          placeholderTextColor="#626572"
          value={search}
          onChangeText={setSearch}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
    alignItems: "center",
  },
  searchBar: {
    marginTop: 60,
    height: 45,
    width: "90%",
    backgroundColor: "#292932",
    borderRadius: 25,

    flexDirection: "row",
    alignItems: "center",

    paddingHorizontal: 14,
  },

  input: {
    flex: 1,
    marginLeft: 10,

    color: "#ffffff",
    fontSize: 16,
  },
});
