import { Group, hasSameGroups, mapGroups } from "@/utils/groups";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Groups from "../../script/main/groups";
import Messages from "../../script/main/messages";
import { API_URL, getAccessToken } from "@/utils/api";

type User = {
  id: string;
  username: string;
  profile_photo: string;
};

export type RealtimeEvent = { type: string; [key: string]: unknown };
type RealtimeListener = (event: RealtimeEvent) => void;

type UsersContextType = {
  users: User[];
  groups: Group[];
  groupsLoading: boolean;
  groupsError: boolean;
  removeUser: (id: string) => void;
  restoreUser: (username: string) => Promise<void>;
  refreshGroups: () => Promise<void>;
  onlineUsers: string[];
  sendRealtime: (event: Record<string, unknown>) => boolean;
  subscribeRealtime: (listener: RealtimeListener) => () => void;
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
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const socketRef = useRef<WebSocket | null>(null);
  const realtimeListenersRef = useRef(new Set<RealtimeListener>());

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

  useEffect(() => {
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout>;
    let retryDelay = 1000;
    let token: string | null = null;

    const emit = (event: RealtimeEvent) => {
      realtimeListenersRef.current.forEach((listener) => listener(event));
    };

    const connect = () => {
      if (!active || !token) return;
      const socket = new WebSocket(`${API_URL.replace("http", "ws")}/ws?token=${encodeURIComponent(token)}`);
      socketRef.current = socket;
      socket.onopen = () => {
        retryDelay = 1000;
        emit({ type: "socket_open" });
      };
      socket.onmessage = ({ data }) => {
        let event: RealtimeEvent;
        try {
          event = JSON.parse(data) as RealtimeEvent;
        } catch {
          return;
        }
        if (event.type === "presence_snapshot" && Array.isArray(event.users)) {
          setOnlineUsers(event.users.filter((username): username is string => typeof username === "string"));
        } else if (event.type === "presence" && typeof event.username === "string") {
          const username = event.username;
          setOnlineUsers((users) => event.online === true
            ? users.includes(username) ? users : [...users, username]
            : users.filter((onlineUsername) => onlineUsername !== username));
        }
        emit(event);
      };
      socket.onclose = (event) => {
        if (socketRef.current === socket) socketRef.current = null;
        if (!active) return;
        setOnlineUsers([]);
        if (event.code === 1008) return;
        retryTimer = setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 10000);
      };
      socket.onerror = () => socket.close();
    };

    getAccessToken().then((accessToken) => {
      if (!active || !accessToken) return;
      token = accessToken;
      connect();
    });

    return () => {
      active = false;
      clearTimeout(retryTimer);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, []);

  const sendRealtime = useCallback((event: Record<string, unknown>) => {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) return false;
    try {
      socket.send(JSON.stringify(event));
      return true;
    } catch {
      return false;
    }
  }, []);

  const subscribeRealtime = useCallback((listener: RealtimeListener) => {
    realtimeListenersRef.current.add(listener);
    return () => {
      realtimeListenersRef.current.delete(listener);
    };
  }, []);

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
      onlineUsers,
      sendRealtime,
      subscribeRealtime,
    }),
    [
      users,
      groups,
      groupsLoading,
      groupsError,
      removeUser,
      restoreUser,
      refreshGroups,
      onlineUsers,
      sendRealtime,
      subscribeRealtime,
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
