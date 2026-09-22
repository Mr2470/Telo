from fastapi import FastAPI, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
import datetime
from src import database
from src.models import SignupRequest, LoginRequest, UploadPostRequest, VerifyEmailRequest, SendMessageRequest, VerifyForgetPasswordRequest, changeUsernameRequest
from jose import jwt, JWTError
from passlib.context import CryptContext
import secrets
from src import email_service
import uuid

from pathlib import Path
from dotenv import load_dotenv
import os


# JWT encoding
load_dotenv()
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")
ACCESS_TOKEN_EXPIRE_MINUTES = os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES")

pwd_context = CryptContext(
    schemes=["argon2"],
    deprecated="auto"
)

security = HTTPBearer()

app = FastAPI()

# Image uploads from client
IMAGE_UPLOAD_DIR = Path("uploads/images")
IMAGE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

PROFILE_UPLOAD_DIR = Path("uploads/profile-photos")
PROFILE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/images", StaticFiles(directory="uploads/images"), name="images")
app.mount("/profile-photos", StaticFiles(directory="uploads/profile-photos"), name="profile-photos")


# ----- OVERALL FILE STRUCTURE -----
# 1. setting up variables 
# 2. all user related endpoints
# 3. all user verification endpoints
# 4. all photo and profilephoto endpoints
# 5. all message related endpoints



# ------- USERS --------
@app.post("/signup")
def signup(user: SignupRequest):
    user.email = user.email.lower().strip()
    user.username=user.username.lower().strip()


    if database.return_user_by_email(user.email):
        # if return_user_by_email is not empty
        raise HTTPException(status_code=400, detail="Email already exists")

    if database.return_user_by_username(user.username):
        # if return_user_by_username is not empty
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
        "profile_photo_url": "NULL",
        "created_at": now.isoformat()
    }



    email_service.send_verification_email(
        user["email"], verification_code
    )


    database.add_user(user)

    return {"message": "Account created. Check email for verification code"}

@app.post("/login")
def login(user: LoginRequest):
    user.username = user.username.lower().strip()
    db_user = database.return_user_by_username(user.username)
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

@app.get("/contacts")
def get_all_my_contacts(
    current_user: dict = Depends(get_current_user)
):
    messages = database.return_all_messages_for(current_user["username"])
    username = current_user["username"]

    contact_names = []
    for message in messages:
        sender = message[5]
        receiver = message[6]

        if sender != username and sender not in contact_names:
            contact_names.append(sender)
        if receiver != username and receiver not in contact_names:
            contact_names.append(receiver)

    contacts = []
    for contact_name in contact_names:
        contacts.append(database.return_user_by_username(contact_name))

    return contacts

@app.get("/contacts/search/{query}")
def search_in_contacts(
    query: str,
    current_user: dict = Depends(get_current_user)
):
    query = query.lower().strip()

    if not query:
        return []

    users = get_all_users()

    searched_users = []

    for user in users:
        username = user[2]

        if username.lower().startswith(query):
            searched_users.append(user)

    return searched_users

@app.delete("/users/{rowid}")
def delete_user_by_rowid(rowid: int):
    database.delete_user_by_rowid(rowid)

@app.post('/users/change-username')
def change_username(
    name: changeUsernameRequest,
    current_user: dict = Depends(get_current_user)
):
    username = current_user["username"]
    new_username = name.new_username.lower().strip()


    if database.return_user_by_username(new_username):
        raise HTTPException(status=401, detail="Username already exists")

    database.change_username(username, new_username)

    return {"message": "username changed successfully"}
    


@app.get("/me")
def get_me(
    current_user: dict = Depends(get_current_user)
):
    return current_user




# ------- VERIFICATION -------
@app.post("/verify-email")
def verify_email(data: VerifyEmailRequest):
    data.email = data.email.lower().strip()

    user = database.return_user_by_email(data.email)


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
    
@app.get("/forget-password")
def send_forget_password_verification_code(email):
    email = email.lower().strip()

    if not database.return_user_by_email(email):
        # if return_user_by_email is Empty
        raise HTTPException(status_code=400, detail="Email doesn't exist")

    
    now = datetime.datetime.now()
    verification_code = f"{secrets.randbelow(1_000_000):06d}"
    expires = now + datetime.timedelta(minutes=10)

    database.set_new_verification_code_for_user(email, verification_code, expires)

    email_service.send_forget_password_verification_code_email(email, verification_code)

    return {"message": "Verification code sent. check your email"}

@app.post("/verify-forgotten-password-email")
def verify_forgotten_password_email(data: VerifyForgetPasswordRequest):
    data.email = data.email.lower().strip()

    user = database.return_user_by_email(data.email)


    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user[4] == 1: # [4] is is_user_verified
        raise HTTPException(status_code=400, detail="email already verified")

    if user[6] != data.code: # [6] is verifictaion_code
        raise HTTPException(status_code=400, detail="Invalid verification code")

    expires = datetime.datetime.fromisoformat(user[5]) # [5] is verification_expires

    if datetime.datetime.now() > expires:
        raise HTTPException(status_code=400, detail="Verification code expired")

    new_hashed_password = pwd_context.hash(data.new_password)

    database.set_users_password(data.email, new_hashed_password)
    database.verify_user_by_email(data.email)

    return { "message": "Email verified successfully, new password set" }


# ------- PHOTOS AND PROFILES -------

@app.post("/upload-profile-photo")
async def upload_profile_photo(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    extention = Path(file.filename).suffix
    filename = f"{uuid.uuid4()}{extention}"

    filepath = PROFILE_UPLOAD_DIR / filename

    with open(filepath, "wb") as buffer:
        buffer.write(await file.read())

    url = f"/profile-photos/{filename}" 
    database.update_profile_photo(current_user["username"], url)

    return {
        "filename": filename,
        "url": url
    }

@app.get("/profile-photos")
def get_url_to_users_profile(username: str): 
    return database.get_url_to_users_profile(username.lower().strip())


# THIS HAS TO BE USER SPECIFIC
@app.post("/upload-image # (under development, doesn't work)")
async def upload_image(file: UploadFile = File(...)):
    extention = Path(file.filename).suffix
    filename = f"{uuid.uuid4()}{extention}"

    filepath = IMAGE_UPLOAD_DIR / filename

    with open(filepath, "wb") as buffer:
        buffer.write(await file.read())

    return {
        "filename": filename,
        "url": f"/images/{filename}"
    }


# ------- MESSAGES -------

@app.post("/messages")
def send_message(
    message: SendMessageRequest,
    current_user: dict = Depends(get_current_user)
):

    if not database.return_user_by_username(message.receiver):
        raise HTTPException(status_code=404, detail="Receiver not found")

    message = {
        "id": str(uuid.uuid4()),
        "content": message.content,
        "file_url": None,
        "file_type": None,
        "sender": current_user["username"],
        "receiver": message.receiver,
        "is_receiver_group": 0, # NEEDS CHANGING
        "created_at": datetime.datetime.now().isoformat()
    }

    database.send_message(message)

    return {"message": "Message sent successfully"}


@app.get("/messages")
def get_all_my_messages_with_user(
    username: str, 
    current_user: dict = Depends(get_current_user)
):
    messages = database.return_all_messages_for(current_user["username"])
    message_with_user = []

    if username.lower() == "all":
        return messages

    if not database.return_user_by_username(username):
        raise HTTPException(status_code=404, detail="User doesn't exist")

    for m in messages:
        if m[5] == username or m[6] == username:
            message_with_user.append(m)
    
    return message_with_user

@app.delete("/messages")
def delete_message_by_rowid(rowid: int):
    database.delete_message_by_rowid(rowid)

