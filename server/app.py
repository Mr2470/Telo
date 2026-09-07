from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from datetime import datetime
import database
from models import SignupRequest, LoginRequest, UploadPostRequest
from jose import jwt, JWTError
from passlib.context import CryptContext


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
    if database.return_by_email(user.email):
        # if return_by_email is not empty
        raise HTTPException(status_code=400, detail="Username already exists")

    if database.return_by_username(user.username):
        # if return_by_email is not empty
        raise HTTPException(status_code=400, detail="Email already in use")


    # hash user's password
    hashed_password = pwd_context.hash(user.password)
    user.password = hashed_password


    database.add_user(user)

@app.post("/login")
def login(user: LoginRequest):
    db_user = database.return_by_username(user.username)
    print(db_user)

    if not db_user: 
        # if there is no user by username in db
        raise HTTPException(status_code=401, detail="Invalid username or password")

    is_password_correct = pwd_context.verify(user.password, db_user[3]) # [3] is password

    if not is_password_correct:
        # if there is no user by username in db
        raise HTTPException(status_code=401, detail="Invalid username or password")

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

@app.post("/posts")
def upload_post(
    post: UploadPostRequest,
    current_user: dict = Depends(get_current_user)
):
    post.created_by_id = current_user["user_id"]
    database.add_post(post)

@app.delete("/posts")
def delete_post_by_rowid(rowid: int):
    pass

@app.get("/posts")
def get_all_posts():
    return database.get_all_posts()

@app.get("/me")
def get_me(
    current_user: dict = Depends(get_current_user)
):
    return current_user
