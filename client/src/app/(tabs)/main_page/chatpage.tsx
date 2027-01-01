import ActionMenu from "@/components/actionmenu";
import ChatBox from "@/components/chatboxes";
import ReplyPreview from "@/components/replypreview";
import { useSettings } from "@/contex/settingscontex";
import { useUsers } from "@/contex/usercontex";
import {
  buildChatList,
  ChatMessage,
  hasSameMessages,
  mapMessageRows,
  mapRealtimeMessage,
  messagePreview,
} from "@/utils/messages";
import { pickAndSendAttachment, pickAndSendPhoto } from "@/utils/attachments";
import { copyText } from "@/utils/clipboard";
import { getProfilePhotoUrl } from "@/utils/profile";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Vibration,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getStoredUsername } from "../../../../script/auth/session";
import Messages from "../../../../script/main/messages";

/** Distance from the bottom (in px) that still counts as "following along". */
const NEAR_BOTTOM_THRESHOLD = 90;

export default function ChatPage() {
  const insets = useSafeAreaInsets();

  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<"auth" | "network" | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ChatMessage | null>(null);
  const [menuTarget, setMenuTarget] = useState<ChatMessage | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [myUsername, setMyUsername] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);

  const scrollViewRef = useRef<ScrollView>(null);
  const positionsRef = useRef<Record<string, number>>({});
  const nearBottomRef = useRef(true);
  const didInitialScrollRef = useRef(false);
  const fetchingRef = useRef(false);
  const didLoadRef = useRef(false);
  const seenRequestRef = useRef<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { username, profile_photo } = useLocalSearchParams<{
    username: string;
    profile_photo: string;
  }>();

  const chatUsername = typeof username === "string" ? username : "";

  const { restoreUser, onlineUsers, sendRealtime, subscribeRealtime } = useUsers();
  const { settings } = useSettings();

  const settingsRef = useRef(settings);
  const myUsernameRef = useRef<string | null>(null);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    myUsernameRef.current = myUsername;
  }, [myUsername]);

  useEffect(() => {
    let active = true;

    getStoredUsername().then((stored) => {
      if (active) {
        setMyUsername(stored);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Reset per-conversation view state when the chat target changes. The
  // writes are deferred into a promise callback so no state or ref is
  // touched synchronously inside the effect body.
  useEffect(() => {
    Promise.resolve().then(() => {
      positionsRef.current = {};
      didInitialScrollRef.current = false;
      nearBottomRef.current = true;
      seenRequestRef.current = null;
      didLoadRef.current = false;
      setMessages([]);
      setLoading(true);
      setLoadError(null);
      setSendError(null);
      setTyping(false);
      setReplyTarget(null);
      setMenuTarget(null);
    });
  }, [chatUsername]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const loadMessages = useCallback(async () => {
    if (!chatUsername || fetchingRef.current) {
      return [];
    }

    fetchingRef.current = true;

    try {
      const messagesInstance = new Messages();
      const result = await messagesInstance.get_usr_msg(chatUsername);

      // The service answers with null when no session token is stored, which
      // is a failure rather than an empty conversation.
      if (result === null) {
        throw Object.assign(new Error("NOT_AUTHENTICATED"), { status: 401 });
      }

      const next = mapMessageRows(result);

      setMessages((current) => (hasSameMessages(current, next) ? current : next));
      setLoadError(null);

      return next;
    } catch (error) {
      console.log("CHAT MESSAGES ERROR:", error);
      setLoadError(
        (error as { status?: number })?.status === 401 ? "auth" : "network",
      );

      return [];
    } finally {
      fetchingRef.current = false;

      if (!didLoadRef.current) {
        didLoadRef.current = true;
        setLoading(false);
      }
    }
  }, [chatUsername]);

  /**
   * Asks the server to mark the newest unread incoming message as read.
   * Respects the "Read receipts" preference and never repeats the same request.
   */
  const markConversationSeen = useCallback(
    async (list: ChatMessage[]) => {
      if (!chatUsername || !settingsRef.current.readReceipts) {
        return;
      }

      const me = myUsernameRef.current;

      // Without knowing the signed-in user the messages cannot be attributed.
      if (!me) {
        return;
      }

      let newestIncoming: ChatMessage | null = null;

      for (let index = list.length - 1; index >= 0; index -= 1) {
        const message = list[index];

        if (
          !message.seenAt &&
          message.sender.trim().toLowerCase() !== me
        ) {
          newestIncoming = message;
          break;
        }
      }

      if (!newestIncoming || seenRequestRef.current === newestIncoming.id) {
        return;
      }

      seenRequestRef.current = newestIncoming.id;

      try {
        const messagesInstance = new Messages();

        await messagesInstance.set_seen({
          message_id: newestIncoming.id,
          username: chatUsername,
        });

        // Re-read so the UI only reflects state the server confirmed.
        await loadMessages();
      } catch (error) {
        console.log("CHAT SEEN ERROR:", error);
        seenRequestRef.current = null;
      }
    },
    [chatUsername, loadMessages],
  );

  // The app-level socket resyncs history after reconnects.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      let typingTimer: ReturnType<typeof setTimeout>;
      loadMessages().then((next) => { if (active) void markConversationSeen(next); });
      const unsubscribe = subscribeRealtime((event) => {
        if (event.type === "socket_open") {
          void loadMessages().then((next) => markConversationSeen(next));
        }
        if (event.type === "message_deleted" && (event.receiver === chatUsername || event.sender === chatUsername)) {
          setMessages((items) => items.filter((item) => item.id !== event.id));
          setReplyTarget((target) => target?.id === event.id ? null : target);
          setMenuTarget((target) => target?.id === event.id ? null : target);
        }
        if (event.type === "message" && event.message && typeof event.message === "object") {
          const msg = event.message as Record<string, unknown>;
          if (msg.receiver === chatUsername || msg.sender === chatUsername) {
            const nextMessage = mapRealtimeMessage(msg);
            if (nextMessage) {
              setMessages((items) => items.some((item) => item.id === nextMessage.id) ? items : [...items, nextMessage]);
            }
          }
        }
        if (event.type === "typing" && event.receiver === chatUsername && !event.group && event.username === chatUsername) {
          setTyping(Boolean(event.typing)); clearTimeout(typingTimer);
          if (event.typing) typingTimer = setTimeout(() => setTyping(false), 2500);
        }
      });
      return () => {
        active = false;
        unsubscribe();
        clearTimeout(typingTimer);
        setTyping(false);
      };
    }, [loadMessages, markConversationSeen, subscribeRealtime]),
  );

  // Jump to the newest message on first load, and afterwards only when the
  // user is already following the conversation.
  useEffect(() => {
    if (messages.length === 0) {
      return;
    }

    if (!didInitialScrollRef.current) {
      didInitialScrollRef.current = true;

      const timer = setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: false });
      }, 60);

      return () => clearTimeout(timer);
    }

    if (!nearBottomRef.current) {
      return;
    }

    const timer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 60);

    return () => clearTimeout(timer);
  }, [messages]);

  const messagesById = useMemo(() => {
    const map = new Map<string, ChatMessage>();

    for (const message of messages) {
      map.set(message.id, message);
    }

    return map;
  }, [messages]);

  const chatList = useMemo(() => buildChatList(messages), [messages]);

  const scrollToMessage = useCallback((id: string) => {
    const offset = positionsRef.current[id];

    if (offset === undefined) {
      return;
    }

    scrollViewRef.current?.scrollTo({
      y: Math.max(offset - 70, 0),
      animated: true,
    });

    setHighlightedId(id);

    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
    }

    highlightTimerRef.current = setTimeout(() => setHighlightedId(null), 1800);
  }, []);

  const deleteMessage = async (message: ChatMessage) => {
    try {
      await new Messages().delete_message(message.id);
      setMessages((items) => items.filter((item) => item.id !== message.id));
      setReplyTarget((target) => target?.id === message.id ? null : target);
    } catch (error) {
      const detail = (error as { detail?: string | null })?.detail;
      setSendError(detail || "Couldn't delete this message. Try again.");
    }
  };

  const canSend = draft.trim().length > 0 && !sending;

  const sendPickedAttachment = async (picker: typeof pickAndSendAttachment) => {
    if (!chatUsername || sending) return;
    setSending(true);
    setSendError(null);
    try {
      const sent = await picker(chatUsername, false);
      if (sent) await loadMessages();
    } catch (error) {
      const detail = (error as { detail?: string | null })?.detail;
      setSendError(detail || (error instanceof Error ? error.message : "File not sent. Try again."));
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async () => {
    if (!chatUsername) {
      return;
    }

    const text = draft.trim();

    if (!text || sending) {
      return;
    }

    setSending(true);
    setSendError(null);

    try {
      if (!sendRealtime({ type: "message", receiver: chatUsername, content: text, reply_to: replyTarget?.id })) {
        const sent = await new Messages().send_msg(chatUsername, text, replyTarget?.id);
        if (!sent) throw Object.assign(new Error("NOT_AUTHENTICATED"), { status: 401 });
      }

      await restoreUser(chatUsername);

      // Draft and reply selection are only cleared once the server accepted
      // the message.
      setDraft("");
      setReplyTarget(null);

      if (settingsRef.current.vibrateOnSend) {
        Vibration.vibrate(12);
      }

      await loadMessages();
    } catch (error) {
      console.log("CHAT SEND ERROR:", error);
      const status = (error as { status?: number })?.status;
      const detail = (error as { detail?: string | null })?.detail;
      setSendError(
        status === 401 || (error instanceof Error && error.message === "NOT_AUTHENTICATED")
          ? "You're signed out. Log in again to send messages."
          : detail || "Message not sent. Check your connection and try again.",
      );
    } finally {
      setSending(false);
    }
  };

  const replySenderLabel = (message: ChatMessage) => {
    const sender = message.sender.trim();

    if (!sender) {
      return "Unknown";
    }

    return myUsername && sender.toLowerCase() === myUsername ? "You" : sender;
  };

  const photoUrl = getProfilePhotoUrl(profile_photo);
  const openProfile = () => {
    if (!chatUsername) {
      return;
    }

    router.push({
      pathname: "/main_page/userprofile",
      params: {
        username: chatUsername,
        profile_photo: profile_photo ?? "",
      },
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === "android"
          ? "padding"
          : Platform.OS === "ios"
            ? "height"
            : undefined
      }
    >
      <View style={styles.chatContainer}>
        <View
          style={[
            styles.header,
            { height: 100 + insets.top, paddingTop: insets.top },
          ]}
        >
          <Pressable
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();

                return;
              }

              router.replace("/main_page/main");
            }}
          >
            <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.headerProfile,
              pressed && styles.headerProfilePressed,
            ]}
            onPress={openProfile}
            accessibilityRole="button"
            accessibilityLabel={`View ${chatUsername} profile`}
          >
            <View style={styles.profileCircle}>
              {photoUrl ? (
                <Image source={{ uri: photoUrl }} style={styles.profileImage} />
              ) : (
                <Text style={styles.profileLetter}>
                  {chatUsername.charAt(0).toUpperCase()}
                </Text>
              )}
            </View>

            <View style={styles.headerInfo}>
              <Text style={styles.username} numberOfLines={1}>
                {chatUsername}
              </Text>

              <Text style={styles.status}>{typing ? "Typing…" : onlineUsers.some((name) => name.toLowerCase() === chatUsername.toLowerCase()) ? "Online" : "Chat"}</Text>
            </View>
          </Pressable>
        </View>

        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(event) => {
            const { contentOffset, contentSize, layoutMeasurement } =
              event.nativeEvent;
            const distanceFromBottom =
              contentSize.height - (contentOffset.y + layoutMeasurement.height);

            nearBottomRef.current = distanceFromBottom < NEAR_BOTTOM_THRESHOLD;
          }}
        >
          {messages.length === 0 ? (
            loading ? (
              <View style={styles.stateBox}>
                <ActivityIndicator color="#A66CFF" />

                <Text style={styles.stateText}>Loading messages…</Text>
              </View>
            ) : loadError === "auth" ? (
              <View style={styles.stateBox}>
                <Ionicons
                  name="lock-closed-outline"
                  size={28}
                  color="#777887"
                />

                <Text style={styles.stateTitle}>Session expired</Text>

                <Text style={styles.stateText}>
                  Log in again to read this conversation.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Go to login"
                  style={({ pressed }) => [
                    styles.retryButton,
                    pressed && styles.retryPressed,
                  ]}
                  onPress={() => router.replace("/login")}
                >
                  <Text style={styles.retryText}>Go to login</Text>
                </Pressable>
              </View>
            ) : loadError ? (
              <View style={styles.stateBox}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={26}
                  color="#777887"
                />

                <Text style={styles.stateTitle}>Couldn&apos;t load messages</Text>

                <Text style={styles.stateText}>
                  Check your connection and try again.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading messages"
                  style={({ pressed }) => [
                    styles.retryButton,
                    pressed && styles.retryPressed,
                  ]}
                  onPress={loadMessages}
                >
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.stateBox}>
                <Ionicons name="chatbubbles-outline" size={30} color="#777887" />

                <Text style={styles.stateTitle}>No messages yet</Text>

                <Text style={styles.stateText}>
                  Say hi to {chatUsername || "start the conversation"}.
                </Text>
              </View>
            )
          ) : null}

          {loadError === "network" && messages.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading messages"
              style={styles.reconnectBanner}
              onPress={loadMessages}
            >
              <Ionicons name="cloud-offline-outline" size={16} color="#C9C6D4" />

              <Text style={styles.reconnectText}>
                Not connected — tap to retry
              </Text>
            </Pressable>
          ) : null}

          {chatList.map((item) => {
            if (item.kind === "day") {
              return (
                <View key={item.key} style={styles.daySeparator}>
                  <Text style={styles.daySeparatorText}>{item.label}</Text>
                </View>
              );
            }

            const message = item.message;
            const referenced = message.replyTo
              ? messagesById.get(message.replyTo)
              : undefined;

            return (
              <View
                key={message.id}
                style={item.groupedWithPrevious ? styles.groupedRow : undefined}
                onLayout={(event) => {
                  positionsRef.current[message.id] = event.nativeEvent.layout.y;
                }}
              >
                <ChatBox
                  id={message.id}
                  sender={message.sender}
                  content={message.content}
                  fileUrl={message.fileUrl}
                  fileType={message.fileType}
                  createdAt={message.createdAt}
                  seenAt={message.seenAt}
                  highlighted={highlightedId === message.id}
                  onLongPress={() => setMenuTarget(message)}
                  reply={
                    message.replyTo
                      ? {
                          senderName: referenced
                            ? replySenderLabel(referenced)
                            : "Unknown",
                          preview: referenced
                            ? messagePreview(referenced.content)
                            : "",
                          available: Boolean(referenced),
                          onPress: referenced
                            ? () => scrollToMessage(referenced.id)
                            : undefined,
                        }
                      : null
                  }
                />
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.composerArea}>
          {replyTarget ? (
            <ReplyPreview
              senderName={replySenderLabel(replyTarget)}
              preview={messagePreview(replyTarget.content)}
              onCancel={() => setReplyTarget(null)}
            />
          ) : null}

          {sendError ? (
            <Text style={styles.sendErrorText}>{sendError}</Text>
          ) : null}

          <View
            style={[styles.sendbar, { marginBottom: 30 + insets.bottom }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choose a photo"
              disabled={sending}
              style={styles.attachButton}
              onPress={() => sendPickedAttachment(pickAndSendPhoto)}
            >
              <Ionicons name="image-outline" size={20} color={sending ? "#777785" : "#FFFFFF"} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Attach a file"
              disabled={sending}
              style={styles.attachButton}
              onPress={() => sendPickedAttachment(pickAndSendAttachment)}
            >
              <Ionicons name="attach" size={21} color={sending ? "#777785" : "#FFFFFF"} />
            </Pressable>
            <TextInput
              style={styles.input}
              placeholder="Write a message..."
              placeholderTextColor="#777785"
              value={draft}
              onChangeText={(text) => {
                setDraft(text);
                sendRealtime({ type: "typing", receiver: chatUsername, typing: !!text.trim() });

                if (sendError) {
                  setSendError(null);
                }
              }}
              multiline
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              disabled={!canSend}
              style={({ pressed }) => [
                styles.sendButton,
                !canSend && styles.sendButtonDisabled,
                pressed && canSend && styles.sendButtonPressed,
              ]}
              onPress={sendMessage}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="send" size={19} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        </View>
      </View>

      <ActionMenu
        visible={menuTarget !== null}
        title={
          menuTarget
            ? replySenderLabel(menuTarget) === "You"
              ? "Your message"
              : `Message from ${replySenderLabel(menuTarget)}`
            : undefined
        }
        subtitle={menuTarget ? messagePreview(menuTarget.content, 140) : undefined}
        items={[
          ...(menuTarget && menuTarget.content.trim()
            ? [
                {
                  label: "Copy",
                  icon: "copy-outline" as const,
                  onPress: () => {
                    const target = menuTarget;

                    setMenuTarget(null);
                    void copyText(target.content, "Message copied");
                  },
                },
              ]
            : []),
          {
            label: "Reply",
            icon: "arrow-undo-outline",
            onPress: () => {
              if (menuTarget) {
                setReplyTarget(menuTarget);
              }

              setMenuTarget(null);
            },
          },
          {
            label: "Delete",
            icon: "trash-outline",
            destructive: true,
            onPress: () => {
              const target = menuTarget;
              setMenuTarget(null);
              if (target) void deleteMessage(target);
            },
          },
        ]}
        onClose={() => setMenuTarget(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0C0B0F",
  },

  chatContainer: {
    flex: 1,
    width: "100%",
    maxWidth: 860,
    alignSelf: "center",
  },

  header: {
    height: 100,
    paddingHorizontal: 15,
    paddingBottom: 12,
    backgroundColor: "#0C0B0F",
    borderBottomWidth: 1,
    borderBottomColor: "#292932",
    flexDirection: "row",
    alignItems: "flex-end",
  },

  backButton: {
    width: 42,
    height: 42,
    marginRight: 6,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
  },

  backButtonPressed: {
    backgroundColor: "#1A1920",
  },

  headerProfile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
  },

  headerProfilePressed: {
    opacity: 0.7,
  },

  profileCircle: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#292932",
    borderWidth: 1,
    borderColor: "#CD84EA",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  profileImage: {
    width: "100%",
    height: "100%",
  },

  profileLetter: {
    color: "#CD84EA",
    fontSize: 20,
    fontWeight: "bold",
  },

  headerInfo: {
    flex: 1,
    marginLeft: 12,
    paddingBottom: 2,
  },

  username: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },

  status: {
    marginTop: 3,
    color: "#777785",
    fontSize: 12,
  },

  messagesContainer: {
    flex: 1,
    width: "100%",
  },

  messagesContent: {
    paddingTop: 18,
    paddingBottom: 18,
    paddingHorizontal: 12,
  },

  groupedRow: {
    marginTop: -3,
  },

  daySeparator: {
    alignSelf: "center",
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: "#17161D",
    borderWidth: 1,
    borderColor: "#27242F",
    borderRadius: 12,
  },

  daySeparatorText: {
    color: "#8B8A99",
    fontSize: 11,
    fontWeight: "600",
  },

  stateBox: {
    alignItems: "center",
    paddingTop: 70,
    paddingHorizontal: 40,
  },

  stateTitle: {
    marginTop: 14,
    marginBottom: 6,
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },

  stateText: {
    marginTop: 10,
    color: "#777887",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },

  retryButton: {
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 15,
    backgroundColor: "#7627FF",
  },

  retryPressed: {
    backgroundColor: "#5F1FD6",
  },

  retryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },

  reconnectBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: "#1B1A22",
    borderWidth: 1,
    borderColor: "#34313F",
  },

  reconnectText: {
    marginLeft: 8,
    color: "#C9C6D4",
    fontSize: 12,
  },

  composerArea: {
    paddingTop: 0,
  },

  sendErrorText: {
    width: "92%",
    marginBottom: 8,
    alignSelf: "center",
    color: "#FF9A9A",
    fontSize: 13,
  },

  sendbar: {
    width: "92%",
    minHeight: 55,
    maxHeight: 120,
    paddingLeft: 20,
    paddingRight: 7,
    alignSelf: "center",
    backgroundColor: "#292932",
    borderWidth: 1,
    borderColor: "#34343F",
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
  },

  input: {
    flex: 1,
    paddingTop: 10,
    paddingBottom: 10,
    color: "#FFFFFF",
    fontSize: 16,
  },

  attachButton: {
    width: 36,
    height: 40,
    marginRight: 5,
    alignItems: "center",
    justifyContent: "center",
  },

  sendButton: {
    width: 43,
    height: 43,
    marginLeft: 8,
    borderRadius: 22,
    backgroundColor: "#8E00A8",
    justifyContent: "center",
    alignItems: "center",
  },

  sendButtonDisabled: {
    backgroundColor: "#3A2A3F",
  },

  sendButtonPressed: {
    backgroundColor: "#6A007F",
    transform: [{ scale: 0.94 }],
  },
});
