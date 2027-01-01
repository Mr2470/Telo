import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL, apiErrorFromResponse } from "../../src/utils/api";

/**
 * Placeholder the backend uses for "no reply target".
 * `SendMessageRequest.reply_to` is a required field, and the server stores
 * `NULL` whenever it equals the string "string".
 */
const NO_REPLY = "string";

export default class Messages {
  async get_contacts() {
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch(`${API_URL}/contacts`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
    return await response.json();
  }
  async get_all_messages() {
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch(
      `${API_URL}/messages?username=${encodeURIComponent("all")}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
    return await response.text();
  }
  /**
   * Sends a private message.
   * `reply_to` must be a message id, or "string" when the message is not a reply.
   */
  async send_msg(receiver, content, reply_to) {
    const data = {
      receiver,
      content,
      reply_to: reply_to && reply_to !== "" ? reply_to : NO_REPLY,
    };
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch(`${API_URL}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
    return await response.json();
  }
  async get_usr_msg(username) {
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch(
      `${API_URL}/messages?username=${encodeURIComponent(username)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
    return await response.json();
  }
  async get_group_msg(group_id) {
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch(
      `${API_URL}/messages?group_id=${encodeURIComponent(group_id)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
    return await response.json();
  }
  /**
   * Sends a group message. `reply_to` is the id of the message being replied
   * to, or omitted for a normal message; the server stores `NULL` for the
   * `"string"` placeholder.
   */
  async send_group_msg(group_id, content, reply_to) {
    const data = {
      receiver: group_id,
      content: content,
      reply_to: reply_to && reply_to !== "" ? reply_to : NO_REPLY,
    };
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch(`${API_URL}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
    return await response.json();
  }
  async delete_message(message_id) {
    const token = await AsyncStorage.getItem("access_token");
    if (!token) throw new ApiError(401);
    const response = await fetch(`${API_URL}/messages/${encodeURIComponent(message_id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw await apiErrorFromResponse(response);
    return await response.json();
  }
  async send_attachment(receiver, is_group, asset) {
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }

    const url = `${API_URL}/messages/attachment`;
    const localUri = !asset.file && !asset.uri.startsWith("blob:") && !asset.uri.startsWith("data:");

    if (localUri) {
      const form = new FormData();
      form.append("receiver", receiver);
      form.append("is_group", String(is_group));
      form.append("file", {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType || "application/octet-stream",
      });

      return await new Promise((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", url);
        request.setRequestHeader("Authorization", `Bearer ${token}`);
        request.onload = () => {
          let body;
          try {
            body = JSON.parse(request.responseText);
          } catch {
            body = null;
          }

          if (request.status >= 200 && request.status < 300) {
            resolve(body);
          } else {
            reject(Object.assign(new Error(`HTTP ${request.status}`), {
              status: request.status,
              detail: typeof body?.detail === "string" ? body.detail : null,
            }));
          }
        };
        request.onerror = () => reject(new Error("Couldn't reach Telo. Check your connection and try again."));
        request.send(form);
      });
    }

    const form = new FormData();
    form.append("receiver", receiver);
    form.append("is_group", String(is_group));
    if (asset.file) {
      form.append("file", asset.file, asset.name);
    } else if (asset.uri.startsWith("blob:") || asset.uri.startsWith("data:")) {
      const blob = await fetch(asset.uri).then((response) => response.blob());
      form.append("file", blob, asset.name);
    }

    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
    return await response.json();
  }
  /**
   * Asks the server to mark a conversation as read.
   *
   * `POST /messages/seen` expects both a username and a group_id field; the
   * unused one is sent as the server's "string" placeholder.
   */
  async set_seen({ message_id, username = "", group_id = "" }) {
    const data = {
      message_id,
      username: username !== "" ? username : NO_REPLY,
      group_id: group_id !== "" ? group_id : NO_REPLY,
    };
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch(`${API_URL}/messages/seen`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw await apiErrorFromResponse(response);
    }
    return true;
  }
}
