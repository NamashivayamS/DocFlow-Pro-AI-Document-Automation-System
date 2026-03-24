from app.core.database import engine, Base, SessionLocal
from app.models.document import User, Document, DocumentMetadata

def init_db():
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if uploader with id=1 exists
        user = db.query(User).filter(User.id == 1).first()
        if not user:
            new_user = User(id=1, username="admin", password_hash="placeholder", role="admin")
            db.add(new_user)
            db.commit()
            print("Default admin user created!")
        else:
            print("Default admin user already exists.")
    finally:
        db.close()
        
    print("Database initialized!")

if __name__ == "__main__":
    init_db()
