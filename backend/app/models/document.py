from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Float
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String, default="staff") # admin, manager, staff

    documents = relationship("Document", back_populates="uploader")

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, index=True)
    file_path = Column(String)
    category = Column(String, index=True) # Invoice, Contract, Report, etc.
    raw_text = Column(Text, nullable=True)
    confidence = Column(Float, default=0.0)
    model_name = Column(String, default="Fallback Classifier")
    status = Column(String, default="pending") # pending, approved, archived
    extracted_name = Column(String, nullable=True)
    extracted_id = Column(String, nullable=True)
    upload_date = Column(DateTime, default=datetime.utcnow)
    uploader_id = Column(Integer, ForeignKey("users.id"))

    uploader = relationship("User", back_populates="documents")
    metadata_entries = relationship("DocumentMetadata", back_populates="document")

class DocumentMetadata(Base):
    __tablename__ = "document_metadata"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id"))
    key = Column(String, index=True)
    value = Column(String)

    document = relationship("Document", back_populates="metadata_entries")
