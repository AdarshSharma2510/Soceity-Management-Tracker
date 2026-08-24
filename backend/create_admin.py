"""CLI helper to create the first admin user.

Usage (from the backend/ directory, after .env is set up):

    python create_admin.py --email admin@example.com --password secret123 --name "Admin"
"""
import argparse

from app.auth import hash_password
from app.database import Base, SessionLocal, engine
from app.models import User


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True)
    parser.add_argument("--name", default="Admin")
    args = parser.parse_args()

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == args.email).first()
        if existing:
            existing.role = "admin"
            existing.password_hash = hash_password(args.password)
            existing.name = args.name
            db.commit()
            print(f"Updated existing user {args.email} -> admin")
        else:
            user = User(
                name=args.name,
                email=args.email,
                password_hash=hash_password(args.password),
                role="admin",
            )
            db.add(user)
            db.commit()
            print(f"Created admin user {args.email}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
