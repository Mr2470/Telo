import AsyncStorage from "@react-native-async-storage/async-storage";
export default class Search {
  async search_by_key(keys) {
    const token = await AsyncStorage.getItem("access_token");

    if (!token) {
      console.log("NO ACCESS TOKEN IN SEARCH PAGE");
      return null;
    }
    const response = await fetch(
      `http://194.48.198.64:8080/contacts/search/${encodeURIComponent(keys)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    const result = await response.json();
    // console.log(`result                 %{result}`);
    return result;
  }
}
