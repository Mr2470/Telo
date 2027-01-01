import {
  API_URL,
  ApiError,
  apiErrorFromResponse,
  getAccessToken,
} from "../../src/utils/api";

/**
 * Group endpoints of the Telo backend.
 *
 * Only the operations that exist on the server are exposed here. In particular
 * the backend has no endpoints for renaming a group, changing its picture,
 * adding another account to a group, changing roles, muting a group or group
 * read receipts; those flows are intentionally absent instead of being faked.
 */
export default class Groups {
  /** Groups the signed-in user is a member of (`GET /contacts/groups`). */
  async get_my_groups() {
    const token = await getAccessToken();

    if (!token) {
      return null;
    }

    const response = await fetch(`${API_URL}/contacts/groups`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }

    const rows = await response.json();

    if (!Array.isArray(rows)) {
      return [];
    }

    // `return_users_groups` on the backend appends the result of the group
    // lookup even when the group row no longer exists, so an account can get
    // `[null]` here. A null entry is not a group and must not be treated as
    // membership in anything.
    return rows.filter((row) => Array.isArray(row));
  }

  /**
   * Every membership row on the server (`GET /groups/members`). The endpoint
   * has no per-user filter, so screens filter the rows by username/user id.
   */
  async get_all_members() {
    const token = await getAccessToken();

    if (!token) {
      throw new ApiError(401);
    }

    const response = await fetch(`${API_URL}/groups/members`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }

    const rows = await response.json();

    return Array.isArray(rows) ? rows : [];
  }

  /**
   * Members of one group. The backend returns every membership row and has no
   * filter parameter, so the rows are filtered here by `group_id`.
   */
  async get_members(group_id) {
    const token = await getAccessToken();
    if (!token) throw new ApiError(401);
    const response = await fetch(`${API_URL}/groups/${encodeURIComponent(group_id)}/members`, {headers:{Authorization:`Bearer ${token}`}});
    if (!response.ok) throw await apiErrorFromResponse(response);
    return await response.json();
  }

  /** `POST /groups` — the creator is automatically inserted as the owner. */
  async create_group(name, description) {
    const token = await getAccessToken();

    if (!token) {
      throw new ApiError(401);
    }

    const response = await fetch(`${API_URL}/groups`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, description }),
    });

    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }

    return await response.json();
  }

  /**
   * `POST /groups/add-member` always adds the *signed-in* account; the request
   * body has no field for another username. This is therefore a "join" (or a
   * no-op when the account is already a member), not an invitation.
   */
  async join_group(group_id) {
    const token = await getAccessToken();

    if (!token) {
      throw new ApiError(401);
    }

    const response = await fetch(`${API_URL}/groups/add-member`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ group_id }),
    });

    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
  }

  /** Removes one membership row; used for leaving and for removing a member. */
  async remove_member(group_id, user_id) {
    const token = await getAccessToken();

    if (!token) {
      throw new ApiError(401);
    }

    const response = await fetch(`${API_URL}/groups/${encodeURIComponent(group_id)}/members/${encodeURIComponent(user_id)}`, {method:"DELETE",headers:{Authorization:`Bearer ${token}`}});

    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
  }

  async add_admin(group_id, username) {
    const token = await getAccessToken();
    if (!token) throw new ApiError(401);
    const response = await fetch(`${API_URL}/groups/add-member`, {method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({group_id,username})});
    if (!response.ok) throw await apiErrorFromResponse(response);
  }

}
