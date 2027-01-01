import { API_URL, ApiError, getAccessToken } from "../../src/utils/api";

/**
 * User / profile endpoints of the Telo backend.
 *
 * `GET /users` returns every user row (prefixed with `rowid`), which is the
 * only endpoint that exposes another user's `biography`, so profile screens
 * read it once and pick the row they need.
 */
export default class Users {
  async update_username(username) {
    const token = await getAccessToken();
    if (!token) throw new ApiError(401);
    const response = await fetch(`${API_URL}/users/change-username`, {method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({new_username:username})});
    if (!response.ok) throw await apiErrorFromResponse(response);
  }
  async get_all_users() {
    const token = await getAccessToken();

    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }

    const response = await fetch(`${API_URL}/users/public`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new ApiError(response.status);
    }

    return await response.json();
  }

  /**
   * Updates the signed-in user's bio.
   *
   * The backend route is `POST /users/biography/{bio}` — the bio travels in the
   * URL path, so it must be encoded and cannot contain a slash.
   */
  async update_bio(bio) {
    const token = await getAccessToken();

    if (!token) {
      console.log("NO ACCESS TOKEN");
      throw new ApiError(401);
    }

    const response = await fetch(
      `${API_URL}/users/biography/${encodeURIComponent(bio)}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.ok) {
      throw new ApiError(response.status);
    }

    return true;
  }
}
