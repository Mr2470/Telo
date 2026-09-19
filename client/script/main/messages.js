import AsyncStorage from "@react-native-async-storage/async-storage";
export default class Messages {
  async get_all_messages() {
    const tocken = await AsyncStorage.getItem("access_tocken");

    if (!tocken) {
      return null;
    }

    const tocken_json = JSON.parse(tocken);

    const response = await fetch(
      `http://194.48.198.64:8080/messages?username=${encodeURIComponent("all")}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tocken_json.access_token}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.text();

    return result;
  }
  async send_msg(receiver, content) {
    const data = {
      receiver: receiver,
      content: content,
    };
    const tocken = await AsyncStorage.getItem("access_tocken");
    if (!tocken) {
      return null;
    }
    const tocken_json = JSON.parse(tocken);
    const response = await fetch(`http://194.48.198.64:8080/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tocken_json.access_token}`,
      },
      body: JSON.stringify(data),
    });
    console.log(await response.text());
  }
  async get_usr_msg(username) {
    const tocken = await AsyncStorage.getItem("access_tocken");
    if (!tocken) {
      return null;
    }
    const tocken_json = JSON.parse(tocken);
    const response = await fetch(
      `http://194.48.198.64:8080/messages?username=${encodeURIComponent(username)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tocken_json.access_token}`,
        },
      },
    );
    const result = await response.json();
    return result;
  }
}
