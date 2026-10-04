import AsyncStorage from "@react-native-async-storage/async-storage";
export default class Messages {
  async get_contacts() {
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch("http://194.48.198.64:8080/contacts", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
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
      `http://194.48.198.64:8080/messages?username=${encodeURIComponent("all")}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.text();
  }
  async send_msg(receiver, content) {
    const data = { receiver, content };
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch("http://194.48.198.64:8080/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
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
      `http://194.48.198.64:8080/messages?username=${encodeURIComponent(username)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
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
      `http://194.48.198.64:8080/messages?group_id=${encodeURIComponent(group_id)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  }
  async send_group_msg(group_id, content) {
    const data = {
      receiver: group_id,
      content: content,
    };
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      console.log("NO ACCESS TOKEN");
      return null;
    }
    const response = await fetch("http://194.48.198.64:8080/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  }
}
