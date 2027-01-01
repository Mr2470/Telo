# Telo special account and group roles

## Promote the special account

1. Create a normal Telo account and verify its email first.
2. In `server/.env`, set `SUPERADMIN_USERNAME=your_exact_username`.
3. Restart the backend. On startup it adds the `role` column if needed and promotes that account to `superadmin`.
4. Sign out and sign back in to get a current access token.

Only one username is promoted by this setting. Keep the `.env` file private. If the username is changed, update this setting and restart the server. Public signup is disabled by default; set `ALLOW_PUBLIC_SIGNUP=true` only if you want to reopen it.

## Use its powers

Sign in normally in the client. To use administrative actions directly, copy the bearer token from the successful `/login` response and send it in `Authorization: Bearer TOKEN`.

| Action | Request |
| --- | --- |
| Create an account | `POST /admin/accounts` with `{"username":"...","email":"...","password":"..."}` |
| Verify an account | `POST /admin/accounts/USER_ID/verify` |
| Delete an account | `DELETE /admin/accounts/USER_ID` |
| Delete all messages | `DELETE /admin/messages` |
| Delete any group | `DELETE /groups/GROUP_ID` |

The regular signup route remains open. The special account can also create groups using `POST /groups`; any group member can join by ID using `POST /groups/add-member` with `{"group_id":"..."}`. In a group, only the owner can promote an existing member to admin through that same endpoint with `{"group_id":"...","username":"..."}`. Owners and admins can remove members and delete their group.

The app still connects to the existing IP over HTTP as requested. Do not use this setup for real passwords on an untrusted network; HTTP does not encrypt login or session traffic.
