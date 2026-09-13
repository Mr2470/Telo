from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import datetime
from src import database
from src.models import SignupRequest, LoginRequest, UploadPostRequest, VerifyEmailRequest, SendMessageRequest
from jose import jwt, JWTError
from passlib.context import CryptContext
import secrets
import src.email_service
import uuid


# MOVE TO .env
# JWT encoding
SECRET_KEY = "673b85fcbed710ea5338db99b393d9f39b98696b3361e903b43ccfeca58b1c73"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30


pwd_context = CryptContext(
    schemes=["argon2"],
    deprecated="auto"
)

security = HTTPBearer()

app = FastAPI()


@app.post("/signup")
def signup(user: SignupRequest):
    user.email = user.email.lower()
    user.username=user.username.lower()


    if database.return_by_email(user.email):
        # if return_by_email is not empty
        raise HTTPException(status_code=400, detail="Email already exists")

    if database.return_by_username(user.username):
        # if return_by_username is not empty
        raise HTTPException(status_code=400, detail="Username already in use")


    # hash user's password
    hashed_password = pwd_context.hash(user.password)
    user.password = hashed_password

    now = datetime.datetime.now()
    verification_code = f"{secrets.randbelow(1_000_000):06d}"
    expires = now + datetime.timedelta(minutes=10)

    user = {
        "id": str(uuid.uuid4()),
        "username": user.username,
        "email": user.email,
        "password": user.password,
        "is_verified": 0,
        "verification_expires": expires.isoformat(),
        "verification_code": verification_code,
        "created_at": now.isoformat()
    }


    database.add_user(user)

    email_service.send_verification_email(
        user["email"], verification_code
    )

    return {"message": "Account created. Check email for verification code"}

@app.post("/verify-email")
def verify_email(data: VerifyEmailRequest):
    data.email = data.email.lower()

    user = database.return_by_email(data.email)


    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user[4] == 1: # [4] is is_user_verified
        raise HTTPException(status_code=400, detail="email already verified")

    if user[6] != data.code: # [6] is verifictaion_code
        raise HTTPException(status_code=400, detail="Invalid verification code")

    expires = datetime.datetime.fromisoformat(user[5]) # [5] is verification_expires

    if datetime.datetime.now() > expires:
        raise HTTPException(status_code=400, detail="Verification code expired")

    database.verify_user_by_email(data.email)

    return { "message": "Email verified successfully" }
    


@app.post("/login")
def login(user: LoginRequest):
    user.username = user.username.lower()
    db_user = database.return_by_username(user.username)
    print(db_user)

    if not db_user: 
        # if there is no user by username in db
        raise HTTPException(status_code=401, detail="Invalid username or password")

    is_password_correct = pwd_context.verify(user.password, db_user[3]) # [3] is password

    if not is_password_correct:
        # if there is no user by username in db
        raise HTTPException(status_code=401, detail="Invalid username or password")

    if db_user[4] != 1:
        raise HTTPException(status_code=403, detail="Please verify your email first")

    token_data = {
        "user_id": db_user[0], # [0] is id
        "username": db_user[1] # [1] is username
    }

    token = jwt.encode(
        token_data,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return {
        "access_token": token,
        "token_type": "bearer"
    }


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    try:

        # decode and validate the JWT
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        # get information stored inside the JWT
        user_id = payload.get("user_id")
        username = payload.get("username")

        if user_id is None or username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        

        return {
            "user_id": user_id,
            "username": username
        }
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")



@app.get("/users")
def get_all_users():
    return database.get_all_users()

@app.delete("/users/{rowid}")
def delete_user_by_rowid(rowid: int):
    database.delete_by_rowid(rowid)

@app.post("/messages")
def send_message(
    message: SendMessageRequest,
    current_user: dict = Depends(get_current_user)
):

    message = {
        "id": str(uuid.uuid4()),
        "content": message.content,
        "sender": current_user["username"],
        "receiver": message.receiver,
        "is_receiver_group": 0, # NEEDS CHANGING
        "created_at": datetime.datetime.now().isoformat()
    }

    database.send_message(message)

    return {"message": "Message sent successfully"}

@app.get("/messages")
def get_all_my_messages(current_user: dict = Depends(get_current_user)):
    messages = database.return_all_messages_for(current_user["username"])

    return messages

@app.post("/posts")
def upload_post(
    post: UploadPostRequest,
    current_user: dict = Depends(get_current_user)
):
    post.created_by_id = current_user["user_id"]
    database.add_post(post)

@app.delete("/messages")
def delete_message_by_rowid(rowid: int):
    database.delete_message_by_rowid(rowid)

@app.get("/posts")
def get_all_posts():
    return database.get_all_posts()

@app.get("/me")
def get_me(
    current_user: dict = Depends(get_current_user)
):
    return current_user
