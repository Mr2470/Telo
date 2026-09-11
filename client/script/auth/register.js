export default class register_usr {
  constructor(username, password, con_password, emailaddr) {
    this.username = username;
    this.password = password;
    this.email = emailaddr;
  }
  // default
  async verify() {
    const data = {
      username: this.username,
      password: this.password,
      email: this.email,
    };
    const response = await fetch("http://194.48.198.64:8080/signup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    console.log("STATUS:", response.status);

    console.log("RESULT:", result);
  }
}
