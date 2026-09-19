import React from "react";
import { StyleSheet, View } from "react-native";
export default function main() {
  return <View style={styles.container}></View>;
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "black",
    flex: 1,
  },
});
