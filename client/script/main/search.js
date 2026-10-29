import {
  API_URL,
  apiErrorFromResponse,
  getAccessToken,
} from "../../src/utils/api";

/**
 * `GET /contacts/search/{query}` searches usernames by prefix and groups by
 * exact group id. Both kinds come back as raw rows, so callers classify them
 * before rendering.
 */
export default class Search {
  async search_by_key(keys) {
    const token = await getAccessToken();

    if (!token) {
      return null;
    }

    const response = await fetch(
      `${API_URL}/contacts/search/${encodeURIComponent(keys)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }

    return await response.json();
  }
}
