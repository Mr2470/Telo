import { Group, hasSameGroups, mapGroups } from "@/utils/groups";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import Groups from "../../script/main/groups";
import Messages from "../../script/main/messages";

type User = {
  id: string;
  username: string;
  profile_photo: string;
};

type UsersContextType = {
  users: User[];
  groups: Group[];
  groupsLoading: boolean;
  groupsError: boolean;
  removeUser: (id: string) => void;
  restoreUser: (username: string) => Promise<void>;
  refreshGroups: () => Promise<void>;
};

const UsersContext = createContext<UsersContextType | null>(null);

/** Keeps the polling loop from replacing an identical list every few seconds. */
function hasSameUsers(current: User[], next: User[]): boolean {
  if (current.length !== next.length) {
    return false;
  }

  for (let index = 0; index < current.length; index += 1) {
    const a = current[index];
    const b = next[index];

    if (
      a.id !== b.id ||
      a.username !== b.username ||
      a.profile_photo !== b.profile_photo
    ) {
      return false;
    }
  }

  return true;
}

export function UsersProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupsError, setGroupsError] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const messages = new Messages();
      const contacts = await messages.get_contacts();

      if (!contacts) {
        setUsers((current) => (current.length === 0 ? current : []));
        return;
      }

      const savedHiddenUsers = await AsyncStorage.getItem("hidden_users");

      const hiddenUsers: string[] = savedHiddenUsers
        ? JSON.parse(savedHiddenUsers)
        : [];

      const newUsers: User[] = contacts
        .filter((user: any) => user && typeof user === "object")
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

      setUsers((current) =>
        hasSameUsers(current, newUsers) ? current : newUsers,
      );
    } catch (error) {
      console.error("ERROR GETTING USERS:", error);
    }
  }, []);

  const refreshGroups = useCallback(async () => {
    try {
      const groupsService = new Groups();
      const groupData = await groupsService.get_my_groups();

      if (groupData === null) {
        setGroups((current) => (current.length === 0 ? current : []));
        setGroupsError(false);
        return;
      }

      const newGroups = mapGroups(groupData);

      setGroups((current) =>
        hasSameGroups(current, newGroups) ? current : newGroups,
      );
      setGroupsError(false);
    } catch (error) {
      console.error("ERROR GETTING GROUPS:", error);
      setGroupsError(true);
    } finally {
      setGroupsLoading(false);
    }
  }, []);

  // The initial load runs through a promise callback so no state is set
  // synchronously inside the effect body; only the poll interval calls the
  // loaders directly (their updates happen after the network awaits).
  useEffect(() => {
    Promise.resolve().then(() => {
      loadUsers();
      refreshGroups();
    });

    const interval = setInterval(() => {
      loadUsers();
      refreshGroups();
    }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, [loadUsers, refreshGroups]);

  const removeUser = useCallback(async (id: string) => {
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
  }, [users]);

  const restoreUser = useCallback(async (username: string) => {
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
  }, []);

  const value = useMemo(
    () => ({
      users,
      groups,
      groupsLoading,
      groupsError,
      removeUser,
      restoreUser,
      refreshGroups,
    }),
    [
      users,
      groups,
      groupsLoading,
      groupsError,
      removeUser,
      restoreUser,
      refreshGroups,
    ],
  );

  return (
    <UsersContext.Provider value={value}>{children}</UsersContext.Provider>
  );
}

export function useUsers() {
  const context = useContext(UsersContext);

  if (!context) {
    throw new Error("useUsers must be used inside UsersProvider");
  }

  return context;
}
