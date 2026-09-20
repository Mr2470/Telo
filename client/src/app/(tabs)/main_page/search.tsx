import Usr from "@/components/usr";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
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

        console.log("SEARCH RESULT:", result);
        console.log("IS ARRAY:", Array.isArray(result));

        if (!Array.isArray(result)) {
          setUsers([]);
          return;
        }

        const formattedUsers: User[] = result.map((user: any[]) => ({
          id: user[0].toString(),
          username: user[2],
          profile_photo: user[7] ?? "",
        }));

        setUsers(formattedUsers);

        console.log("FORMATTED USERS:", formattedUsers);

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

      <ScrollView style={styles.results}>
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

  results: {
    width: "100%",
    flex: 1,
  },
});
