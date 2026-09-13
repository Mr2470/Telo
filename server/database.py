import sqlite3
import uuid
import datetime
import secrets


def create_table_users():
    conn = sqlite3.connect("users.db")
    c = conn.cursor()
    c.execute("""
    CREATE TABLE users (
        id text PRIMARY_KEY UNIQUE,
        username text UNIQUE,
        email text UNIQUE,
        password text,
        is_verified integer,
        verification_expires text,
        verification_code text,
        created_at text
    )
    """)
    conn.close()

def create_table_posts():
    # NEEDS UPDATE
    conn = sqlite3.connect("posts.db")
    c = conn.cursor()
    c.execute("""
    CREATE TABLE posts (
        id text,
        title text,
        body text,
        created_by_id text,
        created_at text
    )
    """)
    conn.close()

def create_table_messages():
    conn = sqlite3.connect("messages.db")
    c = conn.cursor()
    c.execute("""
    CREATE TABLE messages (
        id text PRIMARY KEY UNIQUE,
        content text,
        sender text UNIQUE,
        receiver text,
        is_receiver_group integer,
        created_at text
    )
    """)
    conn.close()

def send_message(message: dict):
    conn = sqlite3.connect("messages.db")
    c = conn.cursor()

    c.execute("""
    INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?)
    """,(
        message["id"], message["content"],
        message["sender"], message["receiver"], 
        message["is_receiver_group"], 
        message["created_at"]
    ))

    conn.commit()

    conn.close()

def return_all_messages_for(user_or_group_username):
    conn = sqlite3.connect("messages.db")
    c = conn.cursor()

    c.execute("""Select rowid, * FROM messages 
    WHERE receiver = ? OR sender = ?""", 
    (user_or_group_username, user_or_group_username,))
    messages = c.fetchall()

    conn.close()

    return messages
    
    

def add_user(user: dict):
    conn = sqlite3.connect("users.db")
    c = conn.cursor()

    c.execute("""
    INSERT INTO users VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """,(
        user["id"], user["username"],
        user["email"], user["password"], user["is_verified"], 
        user["verification_expires"],
        user["verification_code"], user["created_at"],)
    )

    conn.commit()

    conn.close()


def get_all_users():
    conn = sqlite3.connect("users.db")
    c = conn.cursor()
    
    c.execute("SELECT rowid, * FROM users")
    users = c.fetchall()

    conn.close()
    
    return users

def return_by_username(username):
    conn = sqlite3.connect("users.db")
    c = conn.cursor()
    
    c.execute("SELECT * FROM users WHERE username = ?", (username,))
    user = c.fetchone()

    conn.close()

    return user

    
def return_by_email(email):
    conn = sqlite3.connect("users.db")
    c = conn.cursor()
    
    c.execute("SELECT * FROM users WHERE email = ?", (email,))
    user = c.fetchone()


    conn.close()

    return user

def verify_user_by_email(email):
    conn = sqlite3.connect("users.db")
    c = conn.cursor()
    
    c.execute("""UPDATE users
    set is_verified = 1,
    verification_code = NULL,
    verification_expires = NULL
    WHERE email = ?""", (email,))

    conn.commit()

    conn.close()



def delete_by_rowid(rowid):
    conn = sqlite3.connect("users.db")
    c = conn.cursor()

    c.execute("DELETE FROM users WHERE rowid = ?", (rowid,))
    conn.commit()

    conn.close()

def delete_message_by_rowid(rowid):
    conn = sqlite3.connect("messages.db")
    c = conn.cursor()

    c.execute("DELETE FROM messages WHERE rowid = ?", (rowid,))
    conn.commit()

    conn.close()


def add_post(post):
    conn = sqlite3.connect("posts.db")
    c = conn.cursor()

    c.execute("""
    INSERT INTO posts VALUES (?, ?, ?, ?, ?)
    """,(str(uuid.uuid4()), post.title, post.body, post.created_by_id, datetime.datetime.now().isoformat(),)
    )

    conn.commit()

    conn.close()

def get_all_posts():
    conn = sqlite3.connect("posts.db")
    c = conn.cursor()

    c.execute("""Select rowid, * FROM posts""")
    posts = c.fetchall()

    conn.close()

    return posts

    

if __name__ == "__main__":
    # execute user commands if the script is called directly

    db = input('database?(with file type): ')
    command = input('commnad?: ')

    conn = sqlite3.connect(db)
    c = conn.cursor()

    c.execute(command)

    conn.commit()

    conn.close()

create_table_users()