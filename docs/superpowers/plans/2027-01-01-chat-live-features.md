# Chat Live Features Implementation Plan

> **For agentic workers:** This plan is being executed inline in the current workspace.

**Goal:** Deliver messages immediately, allow authorized message deletion, show direct-chat online state, and show typing state in direct and group chats.

**Architecture:** Keep one authenticated WebSocket in the app-wide users provider for message, typing, presence, and delete events. Persist message changes in SQLite, enforce deletion permission on the server, and refresh the visible conversation after reconnects.

**Tech Stack:** FastAPI, SQLite, Expo SDK 57, React Native WebSocket.

**Spec:** User request in the active Codex goal.

## Global Constraints

- Keep the current Expo SDK 57 and FastAPI/SQLite architecture.
- Keep message authorization on the server.
- Remove attachment files when their message is deleted.
- Initial deletion policy: sender can delete own messages; superadmin can delete any.

## Review Focus

- A WebSocket disconnect must not permanently hide a persisted message; reconnect must resync history.
- Deleting an attachment message must also remove its stored file.
- A replaced or closed duplicate socket must not mark a still-connected user offline.
- Group typing state must expire if a client disconnects without sending a final stop event.

### Task 1: Live messages, presence, and typing

**Files:** `server/src/app.py`, `client/src/contex/usercontex.tsx`, `client/src/app/(tabs)/main_page/_layout.tsx`, `client/src/app/(tabs)/main_page/chatpage.tsx`, `client/src/app/(tabs)/main_page/grouppage.tsx`

- [x] Keep a single app-wide message socket and reconnect history sync for direct and group chats.
- [x] Send presence snapshots and online/offline events from the server.
- [x] Show `Online` in the direct chat header when its peer is connected.
- [x] Keep direct typing state and add expiring per-user group typing state.

### Task 2: Delete message

**Files:** `server/src/app.py`, `client/script/main/messages.js`, `client/src/app/(tabs)/main_page/chatpage.tsx`, `client/src/app/(tabs)/main_page/grouppage.tsx`

- [x] Add an authorized delete-by-message-ID route; own message or superadmin.
- [x] Remove attachment storage and broadcast a delete event.
- [x] Add Delete to the existing long-press action menu and remove the row from open chats.

## Verification

- Run `git diff --check`.
- Do not add or run tests unless requested.
