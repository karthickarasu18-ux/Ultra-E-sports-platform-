import sys
sys.path.append('../backend')

from app.core.database import SessionLocal
from app.models.user import User
from app.core.security import hash_password

db = SessionLocal()

import bcrypt

try:
    for i in range(1, 31):
        username = f"player{i}"
        email = f"player{i}@gmail.com"
        password = b"player1234"
        
        hashed = bcrypt.hashpw(password, bcrypt.gensalt()).decode('utf-8')

        # Check if user already exists
        existing = db.query(User).filter(User.email == email).first()
        if not existing:
            new_user = User(
                username=username,
                email=email,
                password_hash=hashed,
                role="player"
            )
            db.add(new_user)
            print(f"Created {email}")
        else:
            print(f"{email} already exists")

    db.commit()
    print("Successfully created all players.")

except Exception as e:
    print(f"Error seeding players: {e}")
    db.rollback()
finally:
    db.close()
