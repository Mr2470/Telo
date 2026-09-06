import sqlite3
import uuid
import datetime


def create_table_users():
    conn = sqlite3.connect("users.db")
    c = conn.cursor()
    c.execute("""
    CREATE TABLE users (
        id text,
        username text,
        email text,
        password text,
        created_at text
    )
    """)
    conn.close()

def create_table_posts():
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

def add_user(user):
    conn = sqlite3.connect("users.db")
    c = conn.cursor()

    c.execute("""
    INSERT INTO users (id, username, email, password, created_at) VALUES (?, ?, ?, ?, ?)
    """,(str(uuid.uuid4()), user.username, user.email, user.password, datetime.datetime.now().isoformat(),)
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

def delete_by_rowid(rowid):
    conn = sqlite3.connect("users.db")
    c = conn.cursor()

    c.execute("DELETE FROM users WHERE rowid = ?", (rowid,))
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
