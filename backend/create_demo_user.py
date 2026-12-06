from getpass import getpass

from database import Base, engine, SessionLocal
from models import User
from pwdlib import PasswordHash

Base.metadata.create_all(bind=engine)

email = input("Demo account email: ").strip().lower()
password = getpass("Demo account password (hidden): ")
confirmation = getpass("Confirm password (hidden): ")

if "@" not in email:
    raise SystemExit("Please enter a valid email address.")

if len(password) < 12:
    raise SystemExit("Password must contain at least 12 characters.")

if password != confirmation:
    raise SystemExit("Passwords do not match.")

db = SessionLocal()

try:
    user = db.query(User).filter(User.email == email).first()

    if user:
        user.hashed_password = PasswordHash.recommended().hash(password)
        user.is_active = True
        print("Existing demo account password updated.")
    else:
        user = User(
            email=email,
            hashed_password=PasswordHash.recommended().hash(password),
            is_active=True,
        )
        db.add(user)
        print("Demo account created.")

    db.commit()
except Exception:
    db.rollback()
    raise
finally:
    db.close()
