from pydantic import BaseModel

class SignupRequest(BaseModel):
    username: str
    password: str
    email: str

class LoginRequest(BaseModel):
    username: str
    password: str

class UploadPostRequest(BaseModel):
    title: str
    body: str
    created_by_id: str

class VerifyEmailRequest(BaseModel):
    email: str
    code: str

class VerifyForgetPasswordRequest(BaseModel):
    email: str
    code: str
    new_password: str


class SendMessageRequest(BaseModel):
    receiver: str
    content: str

class changeUsernameRequest(BaseModel):
    new_username: str