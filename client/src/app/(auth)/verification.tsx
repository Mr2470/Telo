import { StyleSheet, Text, View } from "react-native";

export default function Verification() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>logo</Text>
      </View>
      <View style={styles.card}></View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#101514",
  },

  header: {
    height: 260,
    backgroundColor: "#d9d8d6",
    alignItems: "center",
    paddingTop: 80,
  },

  logo: {
    fontSize: 30,
    fontWeight: "bold",
    color: "white",
  },

  card: {
    marginHorizontal: 30,
    marginTop: -70,

    backgroundColor: "white",

    borderRadius: 8,

    padding: 20,

    elevation: 5,

    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  title: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "600",
  },

  subtitle: {
    textAlign: "center",
    fontSize: 12,
    color: "#777",
    marginTop: 5,
    marginBottom: 20,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",

    borderBottomWidth: 1,
    borderBottomColor: "#ddd",

    marginBottom: 15,
  },

  inputWrapper: {
    flex: 1,
  },

  label: {
    fontSize: 11,
    color: "#999",
  },

  input: {
    height: 30,
    padding: 0,
    fontSize: 14,
  },

  button: {
    height: 48,
    backgroundColor: "#407DF4",

    justifyContent: "center",
    alignItems: "center",

    borderRadius: 4,

    marginTop: 10,

    elevation: 3,
  },

  buttonText: {
    color: "white",
    fontSize: 16,
  },

  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",

    marginTop: 20,
  },

  login: {
    color: "#3274DB",
    fontWeight: "500",
  },
});
