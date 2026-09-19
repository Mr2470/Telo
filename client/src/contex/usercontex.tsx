import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import Messages from "../../script/main/messages";

type User = {
  id: number;
  username: string;
  profile_photo: string;
};

type UsersContextType = {
  users: User[];
  removeUser: (id: number) => void;
};

const UsersContext = createContext<UsersContextType | null>(null);

export function UsersProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);

  // Get logged-in username
  useEffect(() => {
    const loadUsername = async () => {
      try {
        const username = await AsyncStorage.getItem("username");

        if (username) {
          setCurrentUsername(username);
          console.log({ username });
        }
      } catch (error) {
        console.log("Error loading username:", error);
      }
    };

    loadUsername();
  }, []);

  useEffect(() => {
    if (!currentUsername) {
      return;
    }

    const messages = new Messages();
    const updateUsers = async () => {
      try {
        const result = await messages.get_all_messages();

        if (!result) {
          setUsers([]);
          return;
        }

        const messageList = JSON.parse(result);

        const savedHiddenUsers = await AsyncStorage.getItem("hidden_users");

        let hiddenUsers: string[] = savedHiddenUsers
          ? JSON.parse(savedHiddenUsers)
          : [];

        const usernames = new Set<string>();

        /*
         * Find every person involved in a conversation
         */
        for (const message of messageList) {
          const sender = message[5];
          const receiver = message[6];

          if (sender === currentUsername) {
            usernames.add(receiver);
          }

          if (receiver === currentUsername) {
            usernames.add(sender);
          }
        }

        const usersToRestore = new Set<string>();

        for (const message of messageList) {
          const sender = message[5];
          const receiver = message[6];

          if (receiver === currentUsername && hiddenUsers.includes(sender)) {
            usersToRestore.add(sender);
          }
        }
        if (usersToRestore.size > 0) {
          hiddenUsers = hiddenUsers.filter(
            (username) => !usersToRestore.has(username),
          );

          await AsyncStorage.setItem(
            "hidden_users",
            JSON.stringify(hiddenUsers),
          );
        }
        const visibleUsers = Array.from(usernames).filter(
          (username) => !hiddenUsers.includes(username),
        );

        const newUsers: User[] = visibleUsers.map((username, index) => ({
          id: index + 1,
          username: username,
          profile_photo: "",
        }));

        // console.log("Current user:", currentUsername);
        // console.log("Messages:", messageList);
        // console.log("Hidden users:", hiddenUsers);
        // console.log("Users:", newUsers);

        setUsers(newUsers);
      } catch (error) {
        console.log("Error updating users:", error);
      }
    };

    updateUsers();

    const interval = setInterval(updateUsers, 3000);

    return () => {
      clearInterval(interval);
    };
  }, [currentUsername]);

  async function removeUser(id: number) {
    const user = users.find((user) => user.id === id);

    if (!user) {
      return;
    }

    try {
      const savedHiddenUsers = await AsyncStorage.getItem("hidden_users");

      const hiddenUsers: string[] = savedHiddenUsers
        ? JSON.parse(savedHiddenUsers)
        : [];

      if (!hiddenUsers.includes(user.username)) {
        hiddenUsers.push(user.username);
      }

      await AsyncStorage.setItem("hidden_users", JSON.stringify(hiddenUsers));

      setUsers((currentUsers) =>
        currentUsers.filter((currentUser) => currentUser.id !== id),
      );
    } catch (error) {
      console.log("Error hiding user:", error);
    }
  }

  return (
    <UsersContext.Provider
      value={{
        users,
        removeUser,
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
