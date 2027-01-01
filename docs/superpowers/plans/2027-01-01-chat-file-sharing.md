# Chat File Sharing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Send, view, and download private file attachments in direct and group chats.

**Architecture:** The FastAPI server stores one attachment per message in `server/uploads/message-files`, records it in existing message columns, and authenticates both upload and retrieval. Both chat screens use the same attachment service and render message metadata; the existing WebSocket path delivers saved attachment messages live.

**Tech Stack:** FastAPI, SQLite, Expo SDK 57, React Native, Expo DocumentPicker, Expo Sharing, browser Blob downloads.

**Spec:** `docs/superpowers/specs/2027-01-01-chat-file-sharing-design.md`

## Global Constraints

- Maximum 25 MB per file.
- Store files locally on the existing server and allow retrieval only by authenticated conversation participants.
- Support direct and group chats; one attachment per message, without captions.
- Inline-preview supported image formats and force other types to download.
- Keep generated `client/dist` out of commits.

## Review Focus

- Untrusted or oversized uploads must be rejected without creating a message or leaving a partial file.
- A user outside a direct chat or group must not retrieve its attachment.
- Browser and native clients must send auth with attachment downloads.
- Attachment messages must render from history and live WebSocket events.
- Non-image files must download with a safe filename and must not render as active web content.

---

### Task 1: Secure attachment API and message persistence

**Files:**
- Modify: `server/src/app.py`
- Modify: `server/src/database.py`

**Interfaces:**
- Add `POST /messages/attachment` multipart fields `receiver`, `is_group`, and `file`; return the created message row as JSON.
- Add `GET /messages/attachment/{message_id}`; require bearer auth and return an authorized `FileResponse`.
- Add a DB lookup for message id returning the row needed to authorize and serve an attachment.

- [x] Add a shared WebSocket event broadcaster so regular and attachment messages use the same recipient delivery rules.
- [x] Validate recipient or group membership, enforce the 25 MB limit, store with a generated name, and clean up the stored file if persistence fails.
- [x] Return only image types inline; return other attachments as downloads with safe headers and sanitized original filename.
- [x] Compile the server package and inspect route authorization and size handling without modifying user databases.

### Task 2: Shared client attachment data and transfer

**Files:**
- Modify: `client/package.json` and lockfile as needed
- Modify: `client/script/main/messages.js`
- Modify: `client/src/utils/messages.ts`
- Create or modify a focused attachment presentation component under `client/src/components/`

**Interfaces:**
- Add `fileUrl: string | null`, `fileType: string | null`, and display name via existing `content` to `ChatMessage`.
- Add `Messages.send_attachment(receiver, isGroup, asset)` using multipart upload and existing bearer-token storage.
- Use Expo DocumentPicker for selection and Expo Sharing/FileSystem for native downloads; use authenticated fetch plus Blob download on web.

- [x] Add document picker and sharing dependencies using the installed Expo SDK's version-matched install command.
- [x] Map nullable attachment columns and include them when comparing message lists.
- [x] Add transfer helpers with the 25 MB client-side guard and clear user-facing errors.
- [x] Typecheck the client after the shared data/service work.

### Task 3: Direct and group chat UI

**Files:**
- Modify: `client/src/components/chatboxes.tsx`
- Modify: `client/src/app/(tabs)/main_page/chatpage.tsx`
- Modify: `client/src/app/(tabs)/main_page/grouppage.tsx`

**Interfaces:**
- Chat bubbles render image attachments inline and other attachments as a filename plus download/open action.
- Each chat composer exposes file and photo-library buttons; picked media send through the shared `Messages` service.
- Live WebSocket message mapping preserves `file_url` and `file_type`.

- [x] Add image preview and attachment download actions to `ChatBox` while keeping text, replies, and message actions working.
- [x] Wire file and photo-library pickers, send state, and attachment messages into direct chat.
- [x] Wire the same file and photo-library behavior into group chat with `is_group=true` and preserve group sender labels.
- [x] Run TypeScript checking and a web export; confirm the generated `client/dist` stays untracked.
