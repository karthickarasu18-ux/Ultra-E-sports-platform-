from sqlalchemy import create_engine, text
from app.core.config import DATABASE_URL as SQLALCHEMY_DATABASE_URL

engine = create_engine(SQLALCHEMY_DATABASE_URL)

with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN referral_code VARCHAR(50) UNIQUE;"))
        print("Added referral_code")
    except Exception as e:
        print(e)
    
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN referred_by VARCHAR(50);"))
        print("Added referred_by")
    except Exception as e:
        print(e)
        
    conn.commit()
    print("Database fix completed.")
