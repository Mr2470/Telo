import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import Messages from "../../script/main/messages";

type User = {
  id: string;
  username: string;
  profile_photo: string;
};

type Group = {
  id: string;
  name: string;
  description: string;
  profile_photo: string;
  created_by: string;
  created_at: string;
};

type UsersContextType = {
  users: User[];
  groups: Group[];
  removeUser: (id: string) => void;
  restoreUser: (username: string) => Promise<void>;
};

const UsersContext = createContext<UsersContextType | null>(null);

export function UsersProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

  useEffect(() => {
    const messages = new Messages();

    const updateUsers = async () => {
      try {
        const contacts = await messages.get_contacts();

        if (!contacts) {
          setUsers([]);
          return;
        }

        const savedHiddenUsers = await AsyncStorage.getItem("hidden_users");

        const hiddenUsers: string[] = savedHiddenUsers
          ? JSON.parse(savedHiddenUsers)
          : [];

        const newUsers: User[] = contacts
          .filter((user: any) => user && typeof user === "object" && !Array.isArray(user))
          .map((user: any) => ({
            id: user.id,
            username: user.username,
            profile_photo: user.profile_photo ?? "",
          }))
          .filter(
            (user: User) =>
              !hiddenUsers.some(
                (hiddenUsername) =>
                  hiddenUsername.toLowerCase() === user.username.toLowerCase(),
              ),
          );

        setUsers(newUsers);
      } catch (error) {
        console.error("ERROR GETTING USERS:", error);
      }
    };

    const updateGroups = async () => {
      try {
        const accessToken = await AsyncStorage.getItem("access_token");

        if (!accessToken) {
          setGroups([]);
          return;
        }

        const response = await fetch(
          "http://194.48.198.64:8080/contacts/groups",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error(`Failed to get groups: ${response.status}`);
        }

        const groupData = await response.json();

        const newGroups: Group[] = groupData
          .filter((group: any): group is any[] => Array.isArray(group))
          .map((group: any[]) => ({
            id: group[1],
            name: group[2],
            description: group[3],
            profile_photo: group[4] ?? "",
            created_by: group[5],
            created_at: group[6],
          }));

        setGroups(newGroups);
      } catch (error) {
        console.error("ERROR GETTING GROUPS:", error);
      }
    };

    updateUsers();
    updateGroups();

    const interval = setInterval(() => {
      updateUsers();
      updateGroups();
    }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  async function removeUser(id: string) {
    const user = users.find((user) => user.id === id);

    if (!user) {
      return;
    }

    try {
      const savedHiddenUsers = await AsyncStorage.getItem("hidden_users");

      const hiddenUsers: string[] = savedHiddenUsers
        ? JSON.parse(savedHiddenUsers)
        : [];

      if (
        !hiddenUsers.some(
          (username) => username.toLowerCase() === user.username.toLowerCase(),
        )
      ) {
        hiddenUsers.push(user.username);
      }

      await AsyncStorage.setItem("hidden_users", JSON.stringify(hiddenUsers));

      setUsers((currentUsers) =>
        currentUsers.filter((currentUser) => currentUser.id !== id),
      );
    } catch (error) {
      console.error("ERROR REMOVING USER:", error);
    }
  }

  async function restoreUser(username: string) {
    try {
      const savedHiddenUsers = await AsyncStorage.getItem("hidden_users");

      const hiddenUsers: string[] = savedHiddenUsers
        ? JSON.parse(savedHiddenUsers)
        : [];

      const updatedHiddenUsers = hiddenUsers.filter(
        (hiddenUsername) =>
          hiddenUsername.toLowerCase() !== username.toLowerCase(),
      );

      await AsyncStorage.setItem(
        "hidden_users",
        JSON.stringify(updatedHiddenUsers),
      );
    } catch (error) {
      console.error("ERROR RESTORING USER:", error);
    }
  }

  return (
    <UsersContext.Provider
    value={{
        users,
        groups,
        removeUser,
        restoreUser,
      }}
    >
      {children}
    </UsersContext.Provider>
  );
}

export function useUsers() {
  const context = useContext(UsersContext);

  if (!context) {
    throw new Error("useUsers must be used inside UsersProvider");
  }

  return context;
}
