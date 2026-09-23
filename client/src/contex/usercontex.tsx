import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import Messages from "../../script/main/messages";

type User = {
  id: string;
  username: string;
  profile_photo: string;
};

type UsersContextType = {
  users: User[];
  removeUser: (id: string) => void;
  restoreUser: (username: string) => Promise<void>;
};

const UsersContext = createContext<UsersContextType | null>(null);

export function UsersProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    console.log("🔥 UsersProvider useEffect started");
    const messages = new Messages();

    const updateUsers = async () => {
      try {
        const contacts = await messages.get_contacts();

        console.log("🔥 contacts:", contacts);

        if (!contacts) {
          setUsers([]);
          return;
        }

        const savedHiddenUsers = await AsyncStorage.getItem("hidden_users");

        const hiddenUsers: string[] = savedHiddenUsers
          ? JSON.parse(savedHiddenUsers)
          : [];

        const newUsers: User[] = contacts
          .filter((user: any): user is any[] => Array.isArray(user))
          .map((user: any[]) => ({
            id: user[0],
            username: user[1],
            profile_photo: user[7] ?? "",
          }))
          .filter(
            (user: User) =>
              !hiddenUsers.some(
                (hiddenUsername) =>
                  hiddenUsername.toLowerCase() === user.username.toLowerCase(),
              ),
          );

        console.log("🔥 new users:", newUsers);

        setUsers(newUsers);
      } catch (error) {
        console.error("🔥 ERROR:", error);
      }
    };

    updateUsers();

    const interval = setInterval(updateUsers, 3000);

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
    } catch (error) {}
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
    } catch (error) {}
  }

  return (
    <UsersContext.Provider
      value={{
        users,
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
