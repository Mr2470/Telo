import { ChatMessage, mapMessageRows, messagePreview } from "./messages";
import { getProfilePhotoUrl } from "./profile";

/**
 * A group as returned by `GET /contacts/groups` (or by `POST /groups`).
 *
 * `GET /contacts/groups` queries with `SELECT rowid, *`, so the array layout is:
 * 0 rowid, 1 id, 2 name, 3 description, 4 profile_photo_url, 5 created_by,
 * 6 created_at. `POST /groups` returns the same data as an object without the
 * rowid. The backend has no endpoint that updates group information, so these
 * fields are read-only on the client.
 *
 * The backend also returns `null` for a membership whose group row has been
 * deleted. Those entries are skipped by `mapGroups`.
 */
export type Group = {
  rowid: number | null;
  id: string;
  name: string;
  description: string;
  photoUrl: string | null;
  createdBy: string;
  createdAt: string | null;
};

/**
 * A row of `GET /groups/members`:
 * 0 rowid, 1 group_id, 2 user_id, 3 username, 4 role, 5 joined_at.
 *
 * The backend has no endpoint that changes a role; the creator is inserted as
 * `owner` and members joining themselves are inserted as `member`.
 */
export type GroupMember = {
  rowid: number;
  groupId: string;
  userId: string;
  username: string;
  role: string;
  joinedAt: string | null;
};

export type GroupRole = "owner" | "admin" | "member";

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Maps one groups row, either with a leading rowid or as a bare object. */
export function mapGroupRow(raw: unknown): Group | null {
  if (!Array.isArray(raw) || raw.length < 3) {
    return null;
  }

  const hasRowid = typeof raw[0] === "number";
  const offset = hasRowid ? 1 : 0;
  const id = raw[offset];
  const name = raw[offset + 1];

  if (typeof id !== "string" || !id.trim()) {
    return null;
  }

  if (typeof name !== "string" || !name.trim()) {
    return null;
  }

  const rowid = hasRowid ? (raw[0] as number) : null;

  return {
    rowid,
    id: id.trim(),
    name: name.trim(),
    description: text(raw[offset + 2]),
    photoUrl: getProfilePhotoUrl(raw[offset + 3]),
    createdBy: text(raw[offset + 4]),
    createdAt: optionalText(raw[offset + 5]),
  };
}

/**
 * Maps the `group` object returned by `POST /groups`, which has no rowid and
 * uses `profile_photo_url` / `created_by` / `created_at` keys.
 */
export function mapCreatedGroup(raw: unknown): Group | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;

  return mapGroupRow([
    record.id,
    record.name,
    record.description,
    record.profile_photo_url,
    record.created_by,
    record.created_at,
  ]);
}

export function mapGroups(rows: unknown): Group[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  const groups: Group[] = [];

  for (const row of rows) {
    const group = mapGroupRow(row);

    if (group) {
      groups.push(group);
    }
  }

  return groups;
}

export function mapMemberRow(raw: unknown): GroupMember | null {
  if (!Array.isArray(raw) || raw.length < 6) {
    return null;
  }

  const rowid = raw[0];
  const groupId = raw[1];
  const userId = raw[2];
  const username = raw[3];

  if (typeof rowid !== "number" || typeof groupId !== "string") {
    return null;
  }

  if (typeof username !== "string" || !username.trim()) {
    return null;
  }

  return {
    rowid,
    groupId,
    userId: typeof userId === "string" ? userId : "",
    username: username.trim(),
    role: text(raw[4]),
    joinedAt: optionalText(raw[5]),
  };
}

export function mapMembers(rows: unknown): GroupMember[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  const members: GroupMember[] = [];

  for (const row of rows) {
    const member = mapMemberRow(row);

    if (member) {
      members.push(member);
    }
  }

  return members;
}

export function normalizeRole(role?: string | null): string {
  return (role ?? "").trim().toLowerCase();
}

export function roleLabel(role?: string | null): string {
  const value = normalizeRole(role);

  if (value === "owner") {
    return "Owner";
  }

  if (value === "admin" || value === "administrator") {
    return "Admin";
  }

  if (value === "member") {
    return "Member";
  }

  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "Member";
}

export function isOwnerRole(role?: string | null): boolean {
  return normalizeRole(role) === "owner";
}

/**
 * Client-side capability check used only to decide which controls to show.
 * The backend does not enforce roles on its group endpoints.
 */
export function canManageGroup(role?: string | null): boolean {
  const value = normalizeRole(role);

  return value === "owner" || value === "admin" || value === "administrator";
}

export function findMembership(
  members: GroupMember[],
  username?: string | null,
): GroupMember | null {
  const wanted = (username ?? "").trim().toLowerCase();

  if (!wanted) {
    return null;
  }

  return (
    members.find((member) => member.username.toLowerCase() === wanted) ?? null
  );
}

/**
 * Finds the signed-in account's membership row whose group no longer exists.
 *
 * The backend's group deletion path can leave a `group_members` row behind.
 * Because `group_members.user_id` is unique, that invisible row makes every
 * later join fail with a 500 even though the account is in no usable group.
 * Only memberships that are provably missing from the real group list are
 * returned, so valid memberships can never be selected for cleanup.
 */
export function findOrphanedMembership(
  members: GroupMember[],
  groups: Group[],
  username?: string | null,
): GroupMember | null {
  const wanted = (username ?? "").trim().toLowerCase();

  if (!wanted) {
    return null;
  }

  const existingGroupIds = new Set(groups.map((group) => group.id));

  return (
    members.find(
      (member) =>
        member.username.toLowerCase() === wanted &&
        !existingGroupIds.has(member.groupId),
    ) ?? null
  );
}

const ROLE_WEIGHT: Record<string, number> = {
  owner: 0,
  admin: 1,
  administrator: 1,
  member: 2,
};

/** Owners first, then admins, then everyone else alphabetically. */
export function sortMembers(members: GroupMember[]): GroupMember[] {
  return [...members].sort((a, b) => {
    const weightA = ROLE_WEIGHT[normalizeRole(a.role)] ?? 3;
    const weightB = ROLE_WEIGHT[normalizeRole(b.role)] ?? 3;

    if (weightA !== weightB) {
      return weightA - weightB;
    }

    return a.username.localeCompare(b.username);
  });
}

/**
 * Keeps only the messages that belong to this group.
 *
 * `GET /messages?group_id=` has a backend bug: it iterates the signed-in user's
 * groups and returns the messages of the last one instead of the requested id.
 * Filtering by `receiver` guarantees the conversation never shows another
 * group's messages. The backend's `group_members.user_id` primary key currently
 * allows a single group per account, so in practice the ids match.
 */
export function groupMessages(rows: unknown, groupId: string): ChatMessage[] {
  if (!groupId) {
    return [];
  }

  return mapMessageRows(rows).filter(
    (message) => message.receiver === groupId,
  );
}

export function lastMessageOf(messages: ChatMessage[]): ChatMessage | null {
  return messages.length > 0 ? messages[messages.length - 1] : null;
}

/** One-line text used in the conversation list. */
export function groupPreview(
  lastMessage: ChatMessage | null | undefined,
  fallback: string,
): string {
  if (!lastMessage) {
    return fallback;
  }

  return messagePreview(lastMessage.content, 60);
}

export function hasSameGroups(current: Group[], next: Group[]): boolean {
  if (current.length !== next.length) {
    return false;
  }

  for (let index = 0; index < current.length; index += 1) {
    const a = current[index];
    const b = next[index];

    if (
      a.id !== b.id ||
      a.name !== b.name ||
      a.description !== b.description ||
      a.photoUrl !== b.photoUrl ||
      a.createdBy !== b.createdBy ||
      a.createdAt !== b.createdAt ||
      a.rowid !== b.rowid
    ) {
      return false;
    }
  }

  return true;
}

/** Groups with recent activity first; groups without messages keep their order. */
export function sortGroupsByActivity(
  groups: Group[],
  lastMessages: Record<string, ChatMessage | null | undefined>,
): Group[] {
  const timeOf = (group: Group): number => {
    const message = lastMessages[group.id];
    const timestamp = message?.createdAt ?? group.createdAt;

    if (!timestamp) {
      return 0;
    }

    const parsed = Date.parse(timestamp);

    return Number.isNaN(parsed) ? 0 : parsed;
  };

  return [...groups].sort((a, b) => timeOf(b) - timeOf(a));
}
