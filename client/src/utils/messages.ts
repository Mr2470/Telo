import { dayKey, formatDayLabel } from "./datetime";

/**
 * A message as returned by `GET /messages` / `GET /messages/all`.
 *
 * The backend queries with `SELECT rowid, *`, so the array layout is:
 * 0 rowid, 1 id, 2 content, 3 file_url, 4 file_type, 5 sender, 6 receiver,
 * 7 is_receiver_group, 8 created_at, 9 seen_at, 10 reply_to.
 */
export type ChatMessage = {
  id: string;
  content: string;
  fileUrl: string | null;
  fileType: string | null;
  sender: string;
  receiver: string;
  createdAt: string | null;
  seenAt: string | null;
  replyTo: string | null;
};

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

export function mapMessageRow(raw: unknown): ChatMessage | null {
  if (!Array.isArray(raw) || raw.length < 7) {
    return null;
  }

  const id = raw[1];

  if (typeof id !== "string" || !id.trim()) {
    return null;
  }

  return {
    id,
    content: typeof raw[2] === "string" ? raw[2] : "",
    fileUrl: optionalText(raw[3]),
    fileType: optionalText(raw[4]),
    sender: typeof raw[5] === "string" ? raw[5] : "",
    receiver: typeof raw[6] === "string" ? raw[6] : "",
    createdAt: optionalText(raw[8]),
    seenAt: optionalText(raw[9]),
    // Older rows predate the column, hence the undefined-safe read.
    replyTo: optionalText(raw[10]),
  };
}

export function mapRealtimeMessage(raw: unknown): ChatMessage | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const message = raw as Record<string, unknown>;
  return mapMessageRow([
    0,
    message.id,
    message.content,
    message.file_url,
    message.file_type,
    message.sender,
    message.receiver,
    message.is_receiver_group,
    message.created_at,
    message.seen_at,
    message.reply_to,
  ]);
}

export function mapMessageRows(rows: unknown): ChatMessage[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  const messages: ChatMessage[] = [];

  for (const row of rows) {
    const message = mapMessageRow(row);

    if (message) {
      messages.push(message);
    }
  }

  return messages;
}

/** True when both lists contain the same messages in the same order. */
export function hasSameMessages(
  current: ChatMessage[],
  next: ChatMessage[],
): boolean {
  if (current.length !== next.length) {
    return false;
  }

  for (let index = 0; index < current.length; index += 1) {
    const a = current[index];
    const b = next[index];

    if (
      a.id !== b.id ||
      a.content !== b.content ||
      a.fileUrl !== b.fileUrl ||
      a.fileType !== b.fileType ||
      a.seenAt !== b.seenAt ||
      a.replyTo !== b.replyTo ||
      a.createdAt !== b.createdAt
    ) {
      return false;
    }
  }

  return true;
}

/** A rendered row of the conversation: a day separator or a message. */
export type ChatListItem =
  | { kind: "day"; key: string; label: string }
  | { kind: "message"; message: ChatMessage; groupedWithPrevious: boolean };

/**
 * Splits the conversation into day separators plus messages, keeping the
 * backend ordering. A message is marked as grouped when it directly follows
 * another message from the same sender on the same day.
 */
export function buildChatList(messages: ChatMessage[]): ChatListItem[] {
  const items: ChatListItem[] = [];
  let currentDay: string | null = null;
  let previousSender: string | null = null;

  for (const message of messages) {
    const key = dayKey(message.createdAt);

    if (key && key !== currentDay) {
      currentDay = key;
      previousSender = null;
      items.push({
        kind: "day",
        key: `day-${key}`,
        label: formatDayLabel(message.createdAt),
      });
    }

    const sender = message.sender.trim().toLowerCase();

    items.push({
      kind: "message",
      message,
      groupedWithPrevious: previousSender === sender,
    });

    previousSender = sender;
  }

  return items;
}

/** Short one-line preview used by reply quotes and reply bars. */
export function messagePreview(content: string, maxLength = 90): string {
  const singleLine = content.replace(/\s+/g, " ").trim();

  if (!singleLine) {
    return "Message";
  }

  return singleLine.length > maxLength
    ? `${singleLine.slice(0, maxLength - 1).trimEnd()}…`
    : singleLine;
}
