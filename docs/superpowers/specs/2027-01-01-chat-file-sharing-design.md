# Chat file sharing design

## Intent

Let users send files and images in direct and group chats, view images in the conversation, and download or open attachments. The approved storage choice is local server storage with access limited to authenticated conversation participants. The agreed maximum is 25 MB per file.

## Goals and limits

- Pick one file from the platform picker or one photo from the photo library and send it as a chat message.
- Show supported image types inline and let users open/download every attachment.
- Work in direct and group chats, including message history and live WebSocket delivery.
- Keep files on the existing server; do not introduce a cloud storage dependency.
- One attachment per message; text messages remain unchanged. Captions and multiple attachments are out of scope.

## Approaches

- Public static file URLs: smallest server change, but anyone with a link can read private chat content.
- Authenticated local attachments (selected): store files under the server's uploads area and serve through participant-checked API routes. This matches the requested privacy and current self-hosted architecture.
- Third-party object storage: scales independently, but adds credentials, infrastructure, and deployment work the request does not require.

## Design

- Add an authenticated multipart upload endpoint that validates size, sanitizes the display name, assigns a random storage name, verifies the sender may post to the selected direct or group chat, stores metadata in the existing `messages.file_url` and `messages.file_type` columns, and emits the saved message through the existing WebSocket delivery path.
- Add authenticated attachment retrieval that confirms the requester belongs to the conversation (or sent/received the direct message), serves image types inline, and forces other types to download with safe response headers.
- Add a general file picker and a photo-library picker in both chat screens. Render image attachments in the message bubble with a tap-to-open action; render other files as a filename and download/open action. Keep existing text sending and replies intact.
- Use Expo's document picker and file APIs already suited to the project's SDK, adding only the picker dependency if it is not already available.

## Constraints and risks

- Existing message rows already have file URL and MIME type columns, so no database schema migration is planned; the existing content field stores an attachment's display name.
- The server's uploads directory must be included in deployment backups or attachments can be lost when the server is replaced.
- Enforce the 25 MB limit while streaming/reading the upload, not only from a client-reported size. Reject unsupported or malformed image previews; arbitrary file types remain downloadable.
- Existing `client/dist` is generated and must remain excluded from commits per the user's earlier instruction.
