import Usr from "@/components/usr";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Search from "../../../../script/main/search";

type User = {
  id: string;
  username: string;
  profile_photo: string;
};

export default function SearchPage() {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    const loadUsers = async () => {
      if (!search.trim()) {
        setUsers([]);
        return;
      }

      try {
        const searchInstance = new Search();

        const result = await searchInstance.search_by_key(search);

        if (!Array.isArray(result)) {
          setUsers([]);
          return;
        }

        const formattedUsers: User[] = result.map((user: any[]) => ({
          id: user[0].toString(),
          username: user[2],
          profile_photo: user[8] && user[8] !== "NULL" ? user[8] : null,
        }));

        setUsers(formattedUsers);
      } catch (error) {
        console.log("SEARCH ERROR:", error);
        setUsers([]);
      }
    };

    loadUsers();
  }, [search]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={21} color="#777887" />

          <TextInput
            style={styles.input}
            placeholder="Search"
            placeholderTextColor="#777887"
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Search Results</Text>

        {search.trim() !== "" && (
          <Text style={styles.userCount}>{users.length}</Text>
        )}
      </View>

      <ScrollView
        style={styles.results}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.resultsContent}
      >
        {users.map((user) => (
          <Usr
            key={user.id}
            profile_photo={user.profile_photo}
            name={user.username}
            onLongPress={() => console.log("button pressed")}
          />
        ))}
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
    height: 145,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 15,
  },

  searchBar: {
    height: 48,
    width: "88%",
    backgroundColor: "#292932",
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
    borderWidth: 1,
    borderColor: "#33333D",
  },

  input: {
    flex: 1,
    marginLeft: 10,
    color: "#FFFFFF",
    fontSize: 16,
  },

  sectionHeader: {
    height: 50,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: "#29282F",
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "600",
  },

  userCount: {
    marginLeft: 8,
    color: "#777887",
    fontSize: 13,
  },

  results: {
    flex: 1,
    width: "100%",
  },

  resultsContent: {
    paddingBottom: 20,
  },
});
