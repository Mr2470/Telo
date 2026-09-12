export default class LoginVerification {
  constructor(username, password) {
    this.username = username;
    this.password = password;
  }

  async verify() {
    const data = {
      username: this.username,
      password: this.password,
    };
    console.log("before response");
    console.log(this.username);
    console.log(this.password);
    const response = await fetch("http://194.48.198.64:8080/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    const text = await response.text();
    console.log("response:", text);
  }
}
