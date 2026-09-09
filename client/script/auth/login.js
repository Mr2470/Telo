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

    const response = await fetch("http://194.48.198.64:8080/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    // const result = await response.json();
    // console.log("artaiscool");

    // console.log(result);

    const text = await response.text();

    console.log("response:", text);
  }
}
//eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYjg4ODk4ZjktYTg1NC00ODY1LTg4ZTktMjNiNTE2ZDVkMGMxIiwidXNlcm5hbWUiOiJPSE1BTU1BRCJ9.SwSMTvBUUNwEr3cP5GgnaXe2ouedBN5

// const application = new LoginVerification("radion", "234243");

// application.verify();
