# Telo follow-up audit

## What changed

The backend and Expo client now use a role column for the special account, group owner/admin checks, group ID membership, and WebSocket message and typing events. Profile edits persist on the server, signup handles failures, password recovery has a screen, and uploads have an authenticated 5 MB cap with basic image-signature checks.

## Original audit findings

1. **Account data and destructive routes:** fixed. Public search and contacts return only safe fields; full user listings and global destructive operations require the superadmin; account self-deletion is authenticated.
2. **Password transport and masking:** password fields are masked. The app remains on plain HTTP/WebSocket because you asked to keep the current IP and there is no domain/TLS endpoint. Traffic is still visible to network observers.
3. **Group ownership escalation:** fixed. Joining by ID always adds a regular member; clients cannot choose their role. Only group owners promote admins.
4. **Password recovery:** fixed. Requesting a reset no longer clears account verification, and verified accounts can use reset codes.
5. **Group message history:** fixed. History is filtered to the requested group after checking membership.
6. **WebSocket auth and delivery:** fixed. Bearer token validation works via the socket query string, and direct/group messages are persisted and broadcast. Typing events are scoped to a valid recipient or group.
7. **Profile persistence:** fixed. Username and bio edits call authenticated endpoints and update local UI after success.
8. **Unbounded uploads:** fixed to a 5 MB request cap, authenticated upload routes, and basic JPEG/PNG/WebP signature checks. Image dimensions and decompression-bomb limits are not checked.
9. **Signup error handling:** fixed. The client checks `response.ok` before advancing to verification. Public signup is disabled by default; the superadmin creates accounts.
10. **Search work and exposure:** fixed. User search selects public columns in SQL with a 30-row cap; the client debounces requests and group ID results can be joined from search.
11. **Login and password recovery UX:** login errors are shown, password inputs are hidden, and the reset screen can request and apply a code. Rate limits and generic email-existence replies are still missing.
12. **Server setup docs:** fixed. The dependency filename is corrected and `.env.example` documents required values.

## Remaining app improvements

- **Typed API client and base URL:** requests still repeat raw `fetch` and the current IP in several client files. Centralizing them would make future HTTPS migration safer.
- **Group admin screen:** the chat screen displays owners/admins and exposes a promotion form, but the server is the enforcement point; non-owners see an API rejection. There is no dedicated member roster or account-management screen.
- **Chat reliability at scale:** one in-memory socket is tracked per username, with no reconnect/backoff or multi-worker fan-out. SQLite and local upload storage remain single-server choices.
- **Account protection:** no login/reset rate limiting, token revocation, secure mobile token storage, or password policy was added.
- **Deployment:** `server/main.py` still starts reload mode and the API permits wildcard CORS. HTTPS requires a domain or TLS proxy, which is not available yet.
- **Regression tests:** none were added because the repo has no existing test setup; the available FastAPI `TestClient` cannot run here because `httpx2` is missing.

## Verification

- `source server/.venv/bin/activate && python -c 'from src.app import app; print(len(app.routes))'` — passed; 40 routes loaded.
- `python -m compileall -q src` in `server/` — passed.
- `npx tsc --noEmit` in `client/` — passed.
- FastAPI `TestClient` smoke test — blocked because the venv lacks `httpx2`.

**Verdict:** The original functional and authorization findings are addressed in code. The main operational risk is still plain HTTP on the current IP; scale, rate limiting, and test coverage remain limited as described above.
