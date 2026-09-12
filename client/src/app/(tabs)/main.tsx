import React from "react";
import { StyleSheet, View } from "react-native";
export default function main() {
  return (
    <View style={styles.container}>
      <View style={styles.searchBarContainer}></View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  searchBarContainer: {
    height: 100,
    backgroundColor: "blue",
  },
});
