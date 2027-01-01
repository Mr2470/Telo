import Usr from "@/components/usr";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Search from "../../../../script/main/search";

type User = {
  id: string;
  username: string;
  profile_photo: string | null;
  group?: boolean;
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

        const formattedUsers: User[] = result.map((row: any[]) => row.length === 3
          ? {id:row[0],username:row[1],profile_photo:row[2],group:false}
          : {id:row[1],username:row[2],profile_photo:row[4] === "NULL" ? null : row[4],group:true});

        setUsers(formattedUsers);
      } catch (error) {
        console.log("SEARCH ERROR:", error);
        setUsers([]);
      }
    };

    const timer = setTimeout(loadUsers, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={21} color="#8B8A99" />

          <TextInput
            style={styles.input}
            placeholder="Search people"
            placeholderTextColor="#777887"
            value={search}
            onChangeText={setSearch}
            autoFocus
          />

          {search.length > 0 && (
            <Ionicons
              name="close-circle"
              size={20}
              color="#777887"
              onPress={() => setSearch("")}
            />
          )}
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleContainer}>
          <Text style={styles.sectionTitle}>Search Results</Text>

          {search.trim() !== "" && (
            <View style={styles.countBadge}>
              <Text style={styles.userCount}>{users.length}</Text>
            </View>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.results}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.resultsContent}
      >
        {users.length > 0 ? (
          users.map((user) => (
            user.group ? <Pressable key={user.id} onPress={async () => {
              const token = await AsyncStorage.getItem("access_token");
              const response = await fetch("http://194.48.198.64:8080/groups/add-member", {method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({group_id:user.id})});
              if (response.ok) router.push({pathname:"/main_page/grouppage",params:{group_id:user.id,name:user.username,profile_photo:user.profile_photo ?? ""}});
            }}><Text style={{color:"white",padding:18}}>Join {user.username}</Text></Pressable> : <Usr
              key={user.id}
              profile_photo={user.profile_photo}
              name={user.username}
              onLongPress={() => console.log("button pressed")}
            />
          ))
        ) : search.trim() !== "" ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="search-outline" size={30} color="#777887" />
            </View>

            <Text style={styles.emptyTitle}>No users found</Text>

            <Text style={styles.emptyText}>
              Try searching for a different username
            </Text>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="people-outline" size={30} color="#777887" />
            </View>

            <Text style={styles.emptyTitle}>Find someone</Text>

            <Text style={styles.emptyText}>
              Search for people by their username
            </Text>
          </View>
        )}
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
    paddingTop: 55,
    paddingHorizontal: 24,
    paddingBottom: 22,
  },

  title: {
    marginBottom: 18,
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: -0.5,
  },

  searchBar: {
    height: 52,
    width: "100%",
    paddingHorizontal: 17,
    backgroundColor: "#1A1920",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#302E38",
    flexDirection: "row",
    alignItems: "center",
  },

  input: {
    flex: 1,
    marginLeft: 11,
    color: "#FFFFFF",
    fontSize: 16,
  },

  sectionHeader: {
    height: 58,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderColor: "#211F27",
    justifyContent: "center",
  },

  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "600",
  },

  countBadge: {
    minWidth: 25,
    height: 25,
    marginLeft: 9,
    paddingHorizontal: 7,
    backgroundColor: "#292732",
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  userCount: {
    color: "#9997A7",
    fontSize: 12,
    fontWeight: "600",
  },

  results: {
    flex: 1,
    width: "100%",
  },

  resultsContent: {
    paddingTop: 8,
    paddingBottom: 30,
  },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 90,
    paddingHorizontal: 40,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    marginBottom: 18,
    backgroundColor: "#1A1920",
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "#302E38",
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    marginBottom: 7,
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },

  emptyText: {
    color: "#777887",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
  },
});
