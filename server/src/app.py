from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import datetime
from src import database
from src.models import SignupRequest, LoginRequest, UploadPostRequest, VerifyEmailRequest, SendMessageRequest, VerifyForgetPasswordRequest, changeUsernameRequest, createGroupRequest, addToGroupRequest, removeFromGroupRequest, setSeenRequest, CreateAdminRequest
from jose import jwt, JWTError
from passlib.context import CryptContext
import secrets
from src import email_service
import uuid

from pathlib import Path
from dotenv import load_dotenv
import os
from typing import Optional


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
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Image uploads from client
IMAGE_UPLOAD_DIR = Path("uploads/images")
IMAGE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

PROFILE_UPLOAD_DIR = Path("uploads/profile-photos")
PROFILE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MESSAGE_UPLOAD_DIR = Path("uploads/message-files")
MESSAGE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/images", StaticFiles(directory="uploads/images"), name="images")
app.mount("/profile-photos", StaticFiles(directory="uploads/profile-photos"), name="profile-photos")


connected_users = {}
database.ensure_schema()
if os.getenv("SUPERADMIN_USERNAME"):
    root_user = database.return_user_by_username(os.getenv("SUPERADMIN_USERNAME").lower().strip())
    if root_user:
        database.set_role(root_user[0], "superadmin")

def user_role(user):
    return database.get_role(user["user_id"])

def require_superadmin(user):
    if user_role(user) != "superadmin":
        raise HTTPException(status_code=403, detail="Superadmin access required")

def require_group_admin(group_id, user):
    if user_role(user) == "superadmin":
        return "owner"
    membership = database.group_member(group_id, user["user_id"])
    if not membership or membership[0] not in ("owner", "admin"):
        raise HTTPException(status_code=403, detail="Group admin access required")
    return membership[0]


async def broadcast_message(message: dict):
    event = {"type": "message", "message": message}
    if message["is_receiver_group"]:
        recipients = [member[3] for member in database.return_groups_members_group_id(message["receiver"])]
    else:
        recipients = [message["receiver"]]

    for username in set(recipients + [message["sender"]]):
        socket = connected_users.get(username)
        if socket:
            try:
                await socket.send_json(event)
            except (RuntimeError, WebSocketDisconnect):
                if connected_users.get(username) is socket:
                    connected_users.pop(username, None)


async def broadcast_presence(username: str, online: bool):
    event = {"type": "presence", "username": username, "online": online}
    for connected_username, socket in list(connected_users.items()):
        if connected_username == username:
            continue
        try:
            await socket.send_json(event)
        except (RuntimeError, WebSocketDisconnect):
            if connected_users.get(connected_username) is socket:
                connected_users.pop(connected_username, None)


async def broadcast_message_deleted(message):
    group = bool(message[7])
    receiver = message[6]
    recipients = (
        [member[3] for member in database.return_groups_members_group_id(receiver)]
        if group
        else [receiver]
    )
    event = {
        "type": "message_deleted",
        "id": message[1],
        "sender": message[5],
        "receiver": receiver,
        "is_receiver_group": group,
    }
    for username in set(recipients + [message[5]]):
        socket = connected_users.get(username)
        if socket:
            try:
                await socket.send_json(event)
            except (RuntimeError, WebSocketDisconnect):
                if connected_users.get(username) is socket:
                    connected_users.pop(username, None)


def safe_attachment_name(name: str) -> str:
    leaf = name.replace("\\", "/").split("/")[-1].strip()
    safe = "".join(char for char in leaf if char.isprintable() and char not in '\"\\/:*?<>|')
    return safe[:180] if safe not in {"", ".", ".."} else "attachment"


def image_media_type(prefix: bytes) -> str | None:
    if prefix.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if prefix.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if prefix.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif"
    if len(prefix) >= 12 and prefix[:4] == b"RIFF" and prefix[8:12] == b"WEBP":
        return "image/webp"
    if len(prefix) >= 12 and prefix[4:8] == b"ftyp" and prefix[8:12] in {b"heic", b"heix", b"hevc", b"hevx", b"mif1", b"msf1"}:
        return "image/heic"
    return None


def remove_attachment_file(message_id: str | None):
    if message_id:
        (MESSAGE_UPLOAD_DIR / Path(message_id).name).unlink(missing_ok=True)

# ----- OVERALL FILE STRUCTURE -----
# 1. setting up variables
# 2. all user related endpoints
# 3. all user verification endpoints
# 4. all photo and profilephoto endpoints
# 5. all message related endpoints



# ------- USERS --------
@app.post("/signup")
def signup(user: SignupRequest, current_user: dict | None = Depends(lambda: None)):
    if current_user is None and os.getenv("ALLOW_PUBLIC_SIGNUP", "false").lower() != "true":
        raise HTTPException(status_code=403, detail="Account creation is restricted to the superadmin")
    if current_user is not None:
        require_superadmin(current_user)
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
        "created_at": now.isoformat(),
        "biography": "Hey i'm using Telo"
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
        "username": db_user[1], # [1] is username
        "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=int(ACCESS_TOKEN_EXPIRE_MINUTES or 60)),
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
        user = database.return_user_by_id(user_id)
        if not user:
            raise HTTPException(status_code=401, detail="Account no longer exists")


        return {
            "user_id": user_id,
            "username": user[1]
        }
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

@app.post("/admin/accounts")
def admin_create_account(user: SignupRequest, current_user: dict = Depends(get_current_user)):
    require_superadmin(current_user)
    return signup(user, current_user)

@app.delete("/admin/accounts/{user_id}")
def admin_delete_account(user_id: str, current_user: dict = Depends(get_current_user)):
    require_superadmin(current_user)
    database.delete_user_by_id(user_id)
    return {"message": "Account deleted"}

@app.post("/admin/accounts/{user_id}/verify")
def admin_verify_account(user_id: str, current_user: dict = Depends(get_current_user)):
    require_superadmin(current_user)
    database.verify_user_by_id(user_id)
    return {"message": "Account verified"}


@app.get("/users")
def get_all_users(current_user: dict = Depends(get_current_user)):
    require_superadmin(current_user)
    return database.get_all_users()

@app.get("/users/public")
def get_public_user_profiles(current_user: dict = Depends(get_current_user)):
    return database.get_public_profiles()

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
        # add is_receiver_group
        if receiver != username and receiver not in contact_names:
            contact_names.append(receiver)
    contacts = []
    for contact_name in contact_names:
        # here make a dict and return user information there
        # like:
        # id, type(user, group), username(or groupname), profile_url
        contact = database.return_user_by_username(contact_name)
        if contact:
            contacts.append({"id": contact[0], "username": contact[1], "profile_photo": contact[7]})

    return contacts

@app.get("/contacts/groups")
def get_all_my_groups(
    current_user: dict = Depends(get_current_user)
):
    groups = database.return_users_groups(current_user["user_id"])

    return groups

# search in users for username and in groups for group_id
@app.get("/contacts/search/{query}")
def search_in_contacts(
    query: str,
    current_user: dict = Depends(get_current_user)
):
    query = query.lower().strip()

    if not query:
        return []

    users = database.get_public_users(query)
    groups = database.search_groups(query)

    searched_users = []

    for user in users:
        searched_users.append(user)

    for group in groups:
        group_id = group[1]

        if group_id == query:
            searched_users.append(group)

    return searched_users

@app.delete("/users/me")
def delete_my_account(current_user: dict = Depends(get_current_user)):
    database.delete_user_by_id(current_user["user_id"])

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

from fastapi import WebSocket, WebSocketDisconnect
from fastapi.security import HTTPAuthorizationCredentials
from jose import jwt

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):

    auth = websocket.headers.get("Authorization") or f"Bearer {websocket.query_params.get('token', '')}"

    if not auth:
        await websocket.close(code=1008)
        return

    scheme, token = auth.split(" ", 1)

    if scheme.lower() != "bearer":
        await websocket.close(code=1008)
        return

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        current_user = {"user_id": payload["user_id"], "username": payload["username"]}
    except (JWTError, KeyError):
        await websocket.close(code=1008)
        return

    if not current_user:
        await websocket.close(code=1008)
        return

    await websocket.accept()

    username = current_user["username"]
    online_users = [name for name in connected_users if name != username]
    connected_users[username] = websocket
    await websocket.send_json({"type": "presence_snapshot", "users": online_users})
    await broadcast_presence(username, True)

    try:
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "message":
                target = data.get("receiver")
                if data.get("group"):
                    if not database.group_member(target, current_user["user_id"]):
                        await websocket.send_json({"type":"error","message":"Not a group member"}); continue
                else:
                    if not database.return_user_by_username(target):
                        await websocket.send_json({"type":"error","message":"Recipient not found"}); continue
                msg = {"id":str(uuid.uuid4()),"content":str(data.get("content", ""))[:4000],"file_url":None,"file_type":None,"sender":username,"receiver":target,"is_receiver_group":int(bool(data.get("group"))),"created_at":datetime.datetime.now().isoformat(),"seen_at":None,"reply_to":data.get("reply_to")}
                database.send_message(msg)
                await broadcast_message(msg)
            elif data.get("type") == "typing":
                target = data.get("receiver")
                if data.get("group") and not database.group_member(target, current_user["user_id"]):
                    continue
                if not data.get("group") and not database.return_user_by_username(target):
                    continue
                recipients = [m[3] for m in database.return_groups_members_group_id(target)] if data.get("group") else [target]
                for recipient in recipients:
                    socket = connected_users.get(recipient)
                    if socket and recipient != username:
                        try:
                            await socket.send_json({
                                "type": "typing",
                                "username": username,
                                "typing": bool(data.get("typing")),
                                "receiver": target,
                                "group": bool(data.get("group")),
                            })
                        except (RuntimeError, WebSocketDisconnect):
                            if connected_users.get(recipient) is socket:
                                connected_users.pop(recipient, None)

    except WebSocketDisconnect:
        if connected_users.get(username) is websocket:
            connected_users.pop(username, None)
            await broadcast_presence(username, False)

# -------------------------
# ------- BIOGRAPHY -------
# -------------------------

@app.post('/users/biography/{bio}')
def update_biography(
    bio: str,
    current_user: dict = Depends(get_current_user)
):
    username = current_user["username"]

    database.update_biography(username, bio)

# -----------------------
# ------- GROUPS --------
# -----------------------


@app.post("/groups/add-member")
def add_user_to_group(
    request: addToGroupRequest,
    current_user: dict = Depends(get_current_user)
):
    if not database.return_group_group_id(request.group_id):
        raise HTTPException(status_code=404, detail="Group not found")
    if request.username:
        if require_group_admin(request.group_id, current_user) != "owner":
            raise HTTPException(status_code=403, detail="Only the owner can promote group admins")
        target = database.return_user_by_username(request.username.lower().strip())
        if not target:
            raise HTTPException(status_code=404, detail="User not found")
        if not database.group_member(request.group_id, target[0]):
            raise HTTPException(status_code=400, detail="User must join the group first")
        database.set_group_role(request.group_id, target[0], "admin")
        return {"message":"Group admin added"}
    if not database.group_member(request.group_id, current_user["user_id"]):
        database.add_group_member(request.group_id, current_user["user_id"], current_user["username"], "member")
    return {"message":"Joined group"}

@app.delete("/groups/{group_id}/members/{user_id}")
def remove_group_member(group_id: str, user_id: str, current_user: dict = Depends(get_current_user)):
    if user_id != current_user["user_id"]:
        require_group_admin(group_id, current_user)
    database.remove_group_member(group_id, user_id)
    return {"message":"Member removed"}

@app.get("/groups/{group_id}/members")
def get_group_members(group_id: str, current_user: dict = Depends(get_current_user)):
    if user_role(current_user) != "superadmin":
        database_member = database.group_member(group_id, current_user["user_id"])
        if not database_member:
            raise HTTPException(status_code=403, detail="Not a group member")
    return database.return_groups_members_group_id(group_id)

@app.post("/groups")
def create_group(
    group: createGroupRequest,
    current_user: dict = Depends(get_current_user)
):
    group_id = str(uuid.uuid4())
    now = datetime.datetime.now()
    group = {
        "id": group_id,
        "name": group.name,
        "description": group.description,
        "profile_photo_url": "NULL",
        "created_by": current_user["username"],
        "created_at": now.isoformat()
    }

    database.create_group(group)


    database.add_group_member(group_id, current_user["user_id"], current_user["username"], "owner")


    return {"message": "group creted successfully", "group": group}

@app.get("/groups")
def get_all_groups(current_user: dict = Depends(get_current_user)):
    require_superadmin(current_user)
    return database.return_all_groups()

@app.get("/groups/members")
def get_all_group_members(current_user: dict = Depends(get_current_user)):
    return database.return_user_group_members(current_user["user_id"])

@app.delete("/groups/{group_id}")
def delete_group(group_id: str, current_user: dict = Depends(get_current_user)):
    require_group_admin(group_id, current_user)
    for message_id in database.delete_group_by_id(group_id):
        remove_attachment_file(message_id)
    return {"message":"Group deleted"}



# ------- VERIFICATION -------
@app.post("/verify-email")
def verify_email(data: VerifyEmailRequest):
    data.email = data.email.lower().strip()

    user = database.return_user_by_email(data.email)


    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user[4] == 1:
        raise HTTPException(status_code=400, detail="Email already verified")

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
    content = await file.read(5 * 1024 * 1024 + 1)
    if len(content) > 5 * 1024 * 1024 or not content.startswith((b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n", b"RIFF")):
        raise HTTPException(status_code=400, detail="Upload a supported image under 5 MB")
    extention = ".jpg" if content.startswith(b"\xff\xd8\xff") else ".png" if content.startswith(b"\x89PNG") else ".webp"
    filename = f"{uuid.uuid4()}{extention}"

    filepath = PROFILE_UPLOAD_DIR / filename

    with open(filepath, "wb") as buffer:
        buffer.write(content)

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
@app.post("/upload-image")
async def upload_image(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    content = await file.read(5 * 1024 * 1024 + 1)
    if len(content) > 5 * 1024 * 1024 or not content.startswith((b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n", b"RIFF")):
        raise HTTPException(status_code=400, detail="Upload a supported image under 5 MB")
    extention = ".jpg" if content.startswith(b"\xff\xd8\xff") else ".png" if content.startswith(b"\x89PNG") else ".webp"
    filename = f"{uuid.uuid4()}{extention}"

    filepath = IMAGE_UPLOAD_DIR / filename

    with open(filepath, "wb") as buffer:
        buffer.write(content)

    return {
        "filename": filename,
        "url": f"/images/{filename}"
    }


# ------- MESSAGES -------

@app.post("/messages/attachment")
async def send_attachment(
    receiver: str = Form(...),
    is_group: bool = Form(False),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    if is_group:
        if not database.group_member(receiver, current_user["user_id"]):
            raise HTTPException(status_code=403, detail="Not a group member")
    elif not database.return_user_by_username(receiver):
        raise HTTPException(status_code=404, detail="Recipient not found")

    name = safe_attachment_name(file.filename or "attachment")
    message_id = str(uuid.uuid4())
    stored_path = MESSAGE_UPLOAD_DIR / message_id
    temporary_path = MESSAGE_UPLOAD_DIR / f".{message_id}.tmp"
    total = 0
    prefix = b""

    try:
        with temporary_path.open("xb") as output:
            while chunk := await file.read(1024 * 1024):
                total += len(chunk)
                if total > 25 * 1024 * 1024:
                    raise HTTPException(status_code=413, detail="Files must be 25 MB or smaller")
                if len(prefix) < 12:
                    prefix += chunk[: 12 - len(prefix)]
                output.write(chunk)

        if total == 0:
            raise HTTPException(status_code=400, detail="The selected file is empty")

        if is_group and not database.group_member(receiver, current_user["user_id"]):
            raise HTTPException(status_code=403, detail="Not a group member")

        media_type = image_media_type(prefix) or "application/octet-stream"
        os.replace(temporary_path, stored_path)
        message = {
            "id": message_id,
            "content": name,
            "file_url": f"/messages/attachment/{message_id}",
            "file_type": media_type,
            "sender": current_user["username"],
            "receiver": receiver,
            "is_receiver_group": int(is_group),
            "created_at": datetime.datetime.now().isoformat(),
            "seen_at": None,
            "reply_to": None,
        }

        try:
            database.send_message(message)
        except Exception:
            stored_path.unlink(missing_ok=True)
            raise

        await broadcast_message(message)
        return {"message": message}
    finally:
        temporary_path.unlink(missing_ok=True)
        await file.close()


@app.get("/messages/attachment/{message_id}")
def download_attachment(
    message_id: str,
    download: bool = False,
    current_user: dict = Depends(get_current_user),
):
    message = database.return_message_by_id(message_id)
    if not message or not message[3] or message[3] != f"/messages/attachment/{message[1]}":
        raise HTTPException(status_code=404, detail="Attachment not found")

    if message[7]:
        allowed = bool(database.group_member(message[6], current_user["user_id"]))
    else:
        allowed = current_user["username"] in (message[5], message[6])
    if not allowed:
        raise HTTPException(status_code=403, detail="Not allowed to access this attachment")

    path = MESSAGE_UPLOAD_DIR / Path(message_id).name
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Attachment file not found")

    media_type = message[4] if message[4] in {"image/jpeg", "image/png", "image/gif", "image/webp", "image/heic"} else "application/octet-stream"
    disposition = "attachment" if download or media_type == "application/octet-stream" else "inline"
    return FileResponse(
        path,
        media_type=media_type,
        filename=safe_attachment_name(message[2]),
        content_disposition_type=disposition,
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "sandbox",
        },
    )

@app.post("/messages")
async def send_message(
    message: SendMessageRequest,
    current_user: dict = Depends(get_current_user)
):
    is_receiver_group = 0
    user_found = False
    if database.return_user_by_username(message.receiver):
        user_found = True
    if database.return_group_group_id(message.receiver):
        is_receiver_group = True

    if not is_receiver_group and not user_found:
        raise HTTPException(status_code=404, detail="Receiver not found")
    if is_receiver_group and not database.group_member(message.receiver, current_user["user_id"]):
        raise HTTPException(status_code=403, detail="Not a group member")

    reply_to = None
    if message.reply_to != "string":
        reply_to = message.reply_to



    message = {
        "id": str(uuid.uuid4()),
        "content": message.content,
        "file_url": None,
        "file_type": None,
        "sender": current_user["username"],
        "receiver": message.receiver,
        "is_receiver_group": is_receiver_group, # NEEDS CHANGING
        "created_at": datetime.datetime.now().isoformat(),
        "seen_at": None,
        "reply_to": reply_to
    }

    database.send_message(message)
    await broadcast_message(message)

    return {"message": "Message sent successfully"}


@app.get("/messages")
def get_all_my_messages_with_user_or_group(
    username: Optional[str] = None,
    group_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    if username:

        messages = database.return_all_messages_for(current_user["username"])
        message_with_user = []
        if not database.return_user_by_username(username):
            raise HTTPException(status_code=404, detail="Contact not found")


        for m in messages:
            if m[5] == username or m[6] == username:
                message_with_user.append(m)

        return message_with_user

    if group_id:
        if not database.group_member(group_id, current_user["user_id"]):
            raise HTTPException(status_code=403, detail="Not a group member")
        return database.return_group_messages(group_id)


    raise HTTPException(status_code=400, detail="username or group_id required")


@app.delete("/messages/{message_id}")
async def delete_chat_message(
    message_id: str,
    current_user: dict = Depends(get_current_user),
):
    message = database.return_message_by_id(message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    if user_role(current_user) != "superadmin" and message[5] != current_user["username"]:
        raise HTTPException(status_code=403, detail="Only the sender or superadmin can delete this message")

    remove_attachment_file(database.delete_message_by_rowid(message[0]))
    await broadcast_message_deleted(message)
    return {"message": "Message deleted"}

@app.post("/messages/seen")
def set_seen(
    set_seen_req: setSeenRequest,
    current_user: dict = Depends(get_current_user)
):
    message_id = set_seen_req.message_id
    username = set_seen_req.username
    group_id = set_seen_req.group_id

    now = datetime.datetime.now()

    chat_messages = []
    if username != "string": # if its a private chat
        if not database.return_user_by_username(username):
            raise HTTPException(status_code=400, detail="username not found")
        chat_messages =  get_all_my_messages_with_user_or_group(username=username, current_user=current_user)
    elif group_id != "string":
        if not database.return_group_group_id(group_id):
            raise HTTPException(status_code=400, detail="group not found")
        chat_messages = get_all_my_messages_with_user_or_group(group_id=group_id, current_user=current_user)
    else:
        raise HTTPException(status_code=400, detail="username or group_id not set correctly")

    print(chat_messages)
    for message in chat_messages:
        if not message[9]: # if set_seen is not set
            database.set_seen(message[1], now.isoformat())


        if message[1] == message_id: # run until we reach the last message
            return

@app.get("/messages/all")
def get_all_my_messages(current_user: dict = Depends(get_current_user)):
    return database.return_all_messages_for(current_user["username"])
@app.delete("/messages")
def delete_message_by_rowid(rowid: int, current_user: dict = Depends(get_current_user)):
    if user_role(current_user) != "superadmin":
        raise HTTPException(status_code=403, detail="Superadmin access required")
    remove_attachment_file(database.delete_message_by_rowid(rowid))

@app.delete("/admin/messages")
def delete_all_messages(current_user: dict = Depends(get_current_user)):
    require_superadmin(current_user)
    for message_id in database.delete_all_messages():
        remove_attachment_file(message_id)
    return {"message":"All messages deleted"}

@app.get("/me")
def current_user_profile(current_user: dict = Depends(get_current_user)):
    user = database.return_user_by_username(current_user["username"])
    return {"id":user[0],"username":user[1],"email":user[2],"is_verified":bool(user[4]),"profile_photo_url":user[7],"biography":user[9],"role":user[10]}

