import { API_URL } from "./api";

export type UserProfile = {
  id: string;
  username: string;
  email: string | null;
  bio: string;
  photoUrl: string | null;
  createdAt: string | null;
};

/**
 * Turns a stored profile-photo value into a usable URI.
 * The backend stores the literal string "NULL" when a user has no photo.
 */
export function getProfilePhotoUrl(value?: string | null): string | null {
  if (!value || typeof value !== "string") {
    return null;
  }

  const path = value.trim();

  if (!path || path.toLowerCase() === "null") {
    return null;
  }

  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("file://") ||
    path.startsWith("content://") ||
    path.startsWith("data:")
  ) {
    return path;
  }

  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * Maps a raw user row returned by the backend.
 *
 * `GET /users` and `GET /contacts/search` return rows prefixed with `rowid`,
 * `GET /contacts` returns the same columns without that prefix, so the row
 * shape is detected from its first field.
 */
export function mapUserRecord(raw: unknown): UserProfile | null {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const record = raw as Record<string, unknown>;
    if (typeof record.username !== "string") return null;
    return {id:String(record.id ?? ""),username:record.username,email:null,bio:typeof record.biography === "string" ? record.biography : "",photoUrl:getProfilePhotoUrl(typeof record.profile_photo_url === "string" ? record.profile_photo_url : null),createdAt:typeof record.created_at === "string" ? record.created_at : null};
  }
  if (!Array.isArray(raw) || raw.length < 3) {
    return null;
  }

  const offset = typeof raw[0] === "number" ? 1 : 0;
  if (raw.length === 3) return {id:String(raw[0]),username:String(raw[1]),email:null,bio:"",photoUrl:getProfilePhotoUrl(typeof raw[2] === "string" ? raw[2] : null),createdAt:null};
  const id = raw[offset];
  const username = raw[offset + 1];
  const email = raw[offset + 2];
  const photo = raw[offset + 7];
  const createdAt = raw[offset + 8];
  const bio = raw[offset + 9];

  if (typeof username !== "string" || !username.trim()) {
    return null;
  }

  return {
    id: typeof id === "string" ? id : String(id ?? ""),
    username: username.trim(),
    email: typeof email === "string" ? email : null,
    bio: typeof bio === "string" ? bio : "",
    photoUrl: getProfilePhotoUrl(
      typeof photo === "string" ? photo : (photo as string | null),
    ),
    createdAt: typeof createdAt === "string" ? createdAt : null,
  };
}

/** Finds one profile inside a raw list of user rows (case-insensitive). */
export function findUserProfile(
  rows: unknown,
  username?: string | null,
): UserProfile | null {
  if (!Array.isArray(rows) || !username) {
    return null;
  }

  const wanted = username.trim().toLowerCase();

  if (!wanted) {
    return null;
  }

  for (const row of rows) {
    const profile = mapUserRecord(row);

    if (profile && profile.username.toLowerCase() === wanted) {
      return profile;
    }
  }

  return null;
}
