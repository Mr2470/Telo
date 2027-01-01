import sqlite3
import uuid
import datetime
import secrets


# ----- OVERALL FILE STRUCTURE -----
# 1. all user related
# 2. all user verification
# 3. all photo and profilephoto
# 4. all message related


USERS_DB = "databases/users.db"
MESSAGES_DB = "databases/messages.db"
GROUPS_DB = "databases/groups.db"

# ---------------------
# ------- USERS -------
# ---------------------
def create_table_users():
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()
    c.execute("""
    CREATE TABLE users (
        id text PRIMARY KEY UNIQUE,
        username text UNIQUE,
        email text UNIQUE,
        password text,
        is_verified integer,
        verification_expires text,
        verification_code text,
        profile_photo_url text,
        created_at text,
        biography text
    )
    """)
    conn.close()

def ensure_schema():
    with sqlite3.connect(USERS_DB) as conn:
        columns = {row[1] for row in conn.execute("PRAGMA table_info(users)")}
        if "role" not in columns:
            conn.execute("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")


def add_user(user: dict):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("""
    INSERT INTO users (id, username, email, password, is_verified, verification_expires, verification_code, profile_photo_url, created_at, biography) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """,(
        user["id"],
        user["username"],
        user["email"],
        user["password"],
        user["is_verified"],
        user["verification_expires"],
        user["verification_code"],
        user["profile_photo_url"],
        user["created_at"],
        user["biography"],)
    )

    conn.commit()

    conn.close()

def get_all_users():
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("SELECT id, username, profile_photo_url FROM users")
    users = c.fetchall()

    conn.close()

    return users

def return_user_by_username(username):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("SELECT * FROM users WHERE username = ?", (username,))
    user = c.fetchone()

    conn.close()

    return user

def get_public_users(query=""):
    with sqlite3.connect(USERS_DB) as conn:
        return conn.execute("SELECT id, username, profile_photo_url FROM users WHERE username LIKE ? LIMIT 30", (query + "%",)).fetchall()

def get_public_profiles():
    with sqlite3.connect(USERS_DB) as conn:
        return [{"id":r[0],"username":r[1],"profile_photo_url":r[2],"created_at":r[3],"biography":r[4]} for r in conn.execute("SELECT id,username,profile_photo_url,created_at,biography FROM users")]

def search_groups(query=""):
    with sqlite3.connect(GROUPS_DB) as conn:
        return conn.execute("SELECT rowid,* FROM groups WHERE id = ? OR name LIKE ? LIMIT 30", (query, "%" + query + "%")).fetchall()

def get_role(user_id):
    with sqlite3.connect(USERS_DB) as conn:
        row = conn.execute("SELECT role FROM users WHERE id = ?", (user_id,)).fetchone()
        return row[0] if row else None

def return_user_by_id(user_id):
    with sqlite3.connect(USERS_DB) as conn:
        return conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

def set_role(user_id, role):
    with sqlite3.connect(USERS_DB) as conn:
        conn.execute("UPDATE users SET role = ? WHERE id = ?", (role, user_id))


def return_user_by_email(email):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("SELECT * FROM users WHERE email = ?", (email,))
    user = c.fetchone()


    conn.close()

    return user

def delete_user_by_rowid(rowid):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("DELETE FROM users WHERE rowid = ?", (rowid,))
    conn.commit()

    conn.close()

def delete_user_by_id(user_id):
    with sqlite3.connect(USERS_DB) as conn:
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
    with sqlite3.connect(GROUPS_DB) as conn:
        conn.execute("DELETE FROM group_members WHERE user_id = ?", (user_id,))

def verify_user_by_id(user_id):
    with sqlite3.connect(USERS_DB) as conn:
        conn.execute("UPDATE users SET is_verified=1, verification_code=NULL, verification_expires=NULL WHERE id=?", (user_id,))

def set_users_password(email, new_hashed_password):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("""UPDATE users SET
    password = ?
    WHERE email = ?""", (new_hashed_password, email,))
    conn.commit()

    conn.close()

def change_username(username, new_username):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("""UPDATE users SET
    username = ?
    WHERE username = ?""", (new_username, username,))
    conn.commit()

    conn.close()

# -------------------------
# ------- BIGRAPGHY -------
# -------------------------

def update_biography(username, bio):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("""UPDATE users SET
    biography = ?
    WHERE username = ?""", (bio, username,))
    conn.commit()

    conn.close()



# ----------------------
# ------- GROUPS -------
# ----------------------

def create_table_groups():
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    CREATE TABLE groups (
    id text PRIMARY KEY UNIQUE,
    name text,
    description text,
    profile_photo_url text,
    created_by text,
    created_at text
    )
    """)
    conn.close()


def create_table_group_members():
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    CREATE TABLE group_members (
    group_id text,
    user_id text,
    username,
    role text,
    joined_at text
    )
    """)
    conn.close()

def create_group(group: dict):
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    INSERT INTO groups VALUES (?, ?, ?, ?, ?, ?)
    """, (
    group["id"],
    group["name"],
    group["description"],
    group["profile_photo_url"],
    group["created_by"],
    group["created_at"],
    ))
    conn.commit()
    conn.close()

def add_user_to_group(member: dict):
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    INSERT INTO group_members VALUES (?, ?, ?, ?, ?)
    """, (
    member["group_id"],
    member["user_id"],
    member["username"],
    member["role"],
    member["joined_at"],
    ))
    conn.commit()
    conn.close()

def return_all_groups():
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    SELECT rowid,* FROM groups
    """
    )
    groups = c.fetchall()
    conn.close()

    return groups

def return_all_group_members():
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    SELECT rowid,* FROM group_members
    """
    )
    members = c.fetchall()
    conn.close()

    return members

def return_user_group_members(user_id):
    with sqlite3.connect(GROUPS_DB) as conn:
        return conn.execute("SELECT rowid,* FROM group_members WHERE user_id = ?", (user_id,)).fetchall()

def group_member(group_id, user_id):
    with sqlite3.connect(GROUPS_DB) as conn:
        return conn.execute("SELECT role FROM group_members WHERE group_id = ? AND user_id = ?", (group_id, user_id)).fetchone()

def set_group_role(group_id, user_id, role):
    with sqlite3.connect(GROUPS_DB) as conn:
        conn.execute("UPDATE group_members SET role = ? WHERE group_id = ? AND user_id = ?", (role, group_id, user_id))

def add_group_member(group_id, user_id, username, role):
    with sqlite3.connect(GROUPS_DB) as conn:
        conn.execute("INSERT INTO group_members (group_id,user_id,username,role,joined_at) VALUES (?,?,?,?,?)", (group_id,user_id,username,role,datetime.datetime.now().isoformat()))

def remove_group_member(group_id, user_id):
    with sqlite3.connect(GROUPS_DB) as conn:
        conn.execute("DELETE FROM group_members WHERE group_id = ? AND user_id = ?", (group_id,user_id))

def remove_user_from_group_rowid(group_id, rowid):
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()

    c.execute("DELETE FROM group_members WHERE rowid = ? AND group_id = ?", (rowid, group_id, ))
    conn.commit()

    conn.close()

def delete_group_rowid(rowid):
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()

    c.execute("DELETE FROM groups WHERE rowid = ?", (rowid,))
    conn.commit()

    conn.close()

def delete_group_by_id(group_id):
    with sqlite3.connect(GROUPS_DB) as conn:
        conn.execute("DELETE FROM group_members WHERE group_id = ?", (group_id,))
        conn.execute("DELETE FROM groups WHERE id = ?", (group_id,))
    with sqlite3.connect(MESSAGES_DB) as conn:
        attachment_ids = [row[0] for row in conn.execute(
            "SELECT id FROM messages WHERE receiver = ? AND is_receiver_group = 1 AND file_url IS NOT NULL",
            (group_id,),
        )]
        conn.execute("DELETE FROM messages WHERE receiver = ? AND is_receiver_group = 1", (group_id,))
    return attachment_ids

def return_groups_members_rowid(rowid):
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    SELECT rowid,* FROM group_members WHERE rowid = ?
    """, (rowid,)
    )
    group_members = c.fetchall()
    conn.close()

    return group_members

def return_groups_members_group_id(group_id):
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    SELECT rowid,* FROM group_members WHERE group_id = ?
    """, (group_id,)
    )
    group_members = c.fetchall()
    conn.close()

    return group_members

def return_group_group_id(group_id):
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    SELECT rowid,* FROM groups WHERE id = ?
    """, (group_id,))
    group = c.fetchone()
    conn.close()

    return group

def return_users_groups(user_id):
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()
    c.execute("""
    SELECT group_id FROM group_members WHERE user_id = ?
    """, (user_id,))

    groups_ids = c.fetchall()
    conn.close()


    groups = []
    for group_id in groups_ids:
        groups.append(return_group_group_id(group_id[0]))

    return groups


# ----------------------------
# ------- VERIFICATION -------
# ----------------------------
def verify_user_by_email(email):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("""UPDATE users
    set is_verified = 1,
    verification_code = NULL,
    verification_expires = NULL
    WHERE email = ?""", (email,))

    conn.commit()

    conn.close()

def set_new_verification_code_for_user(email, code, expires):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    print("im here")

    c.execute("""UPDATE users SET
    verification_code = ?, verification_expires = ?
    WHERE email = ?""", (code, expires, email,))
    conn.commit()

    conn.close()


# -----------------------------------
# ------- PHOTOS AND PROFILES -------
# -----------------------------------
def update_profile_photo(username, profile_photo_url):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("UPDATE users SET profile_photo_url = ? WHERE username = ?", (profile_photo_url, username,))
    conn.commit()

    conn.close()

def get_url_to_users_profile(username: str):
    conn = sqlite3.connect(USERS_DB)
    c = conn.cursor()

    c.execute("SELECT profile_photo_url FROM users WHERE username = ?", (username, ))
    profile_url = c.fetchone()
    conn.commit()

    conn.close()

    return profile_url



# ------------------------
# ------- MESSAGES -------
# ------------------------
def create_table_messages():
    conn = sqlite3.connect(MESSAGES_DB)
    c = conn.cursor()
    c.execute("""
    CREATE TABLE messages (
        id text PRIMARY KEY UNIQUE,
        content text,
        file_url text,
        file_type text,
        sender text,
        receiver text,
        is_receiver_group integer,
        created_at text,
        seen_at text,
        reply_to text
    )
    """)
    conn.close()

def send_message(message: dict):
    conn = sqlite3.connect(MESSAGES_DB)
    c = conn.cursor()

    c.execute("""
    INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """,(
        message["id"], message["content"],
        message["file_url"], message["file_type"],
        message["sender"], message["receiver"],
        message["is_receiver_group"],
        message["created_at"],
        message["seen_at"],
        message["reply_to"]
    ))

    conn.commit()

    conn.close()

def return_message_by_id(message_id: str):
    with sqlite3.connect(MESSAGES_DB) as conn:
        return conn.execute(
            "SELECT rowid, * FROM messages WHERE id = ?", (message_id,)
        ).fetchone()

def return_all_messages_for(user_or_group_username):
    conn = sqlite3.connect(MESSAGES_DB)
    c = conn.cursor()

    c.execute("""Select rowid, * FROM messages
    WHERE receiver = ? OR sender = ?""",
    (user_or_group_username, user_or_group_username,))
    messages = c.fetchall()

    conn.close()

    return messages

def return_group_messages(group_id):
    with sqlite3.connect(MESSAGES_DB) as conn:
        return conn.execute("SELECT rowid,* FROM messages WHERE receiver = ? AND is_receiver_group = 1 ORDER BY created_at", (group_id,)).fetchall()

def delete_message_by_rowid(rowid):
    with sqlite3.connect(MESSAGES_DB) as conn:
        message = conn.execute("SELECT id, file_url FROM messages WHERE rowid = ?", (rowid,)).fetchone()
        conn.execute("DELETE FROM messages WHERE rowid = ?", (rowid,))
    return message[0] if message and message[1] else None

def delete_all_messages():
    with sqlite3.connect(MESSAGES_DB) as conn:
        attachment_ids = [row[0] for row in conn.execute("SELECT id FROM messages WHERE file_url IS NOT NULL")]
        conn.execute("DELETE FROM messages")
    return attachment_ids

def set_seen(message_id, seen_at):
    conn = sqlite3.connect(MESSAGES_DB)
    c = conn.cursor()

    c.execute("UPDATE messages SET seen_at = ? WHERE id = ?", (seen_at, message_id,))
    conn.commit()

    conn.close()

# NOT TESTED
def return_messages_private_chat(user1, user2):
    conn = sqlite3.connect(MESSAGES_DB)
    c = conn.cursor()

    c.execute("""
    SELECT rowid,* FROM messages WHERE (sender = ? AND receiver = ?) OR (sender = ? AND receiver = ?)
    """, (user1, user2, user2, user1,))
    conn.commit()
    messages = conn.fetchall()

    conn.close()
    return messages

# NOT TESTED
def return_messages_group_chat(group_id):
    conn = sqlite3.connect(MESSAGES_DB)
    c = conn.cursor()

    c.execute("""
    SELECT rowid,* FROM messages WHERE receiver = ?
    """, (group_id,))
    conn.commit()
    messages = conn.fetchall()

    conn.close()
    return messages




if __name__ == "__main__":
    # execute user commands if the script is called directly
    pass
    conn = sqlite3.connect(GROUPS_DB)
    c = conn.cursor()

    c.execute("""
    DROP TABLE group_members
    """,)
    conn.commit()
    create_table_group_members()

    conn.close()


