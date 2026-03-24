from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from app.core.database import get_db, BASE_DIR
from app.models.document import Document as DBDocument
from app.services.ocr_service import OCRService
from app.services.classifier_service import ClassificationService
from app.services.search_service import SearchService
from app.services.extractor_service import ExtractorService
import os
import shutil

router = APIRouter()
analytics_router = APIRouter()
ocr_service = OCRService()
classifier_service = ClassificationService()

UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# ─── STATIC ROUTES (must come BEFORE /{doc_id} catch-all) ───

@router.post("/upload/")
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        file_path = os.path.join(UPLOAD_DIR, file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        with open(file_path, "rb") as f:
            content = f.read()
        
        extracted_text = await ocr_service.extract_text(content, file.filename)
        
        try:
            classification_result = await classifier_service.classify(extracted_text, file.filename)
        except Exception as ce:
            print(f"Classification failed: {ce}")
            classification_result = {"category": "Other", "confidence": 0.5, "model_name": "Error-Fallback"}
        
        extracted_entities = ExtractorService.extract_entities(extracted_text, classification_result["category"])
        
        db_doc = DBDocument(
            filename=file.filename,
            file_path=file_path,
            category=classification_result["category"],
            confidence=classification_result["confidence"],
            model_name=classification_result["model_name"],
            raw_text=extracted_text,
            extracted_name=extracted_entities["name"],
            extracted_id=extracted_entities["id_number"],
            uploader_id=1
        )
        db.add(db_doc)
        db.commit()
        db.refresh(db_doc)
        
        return {
            "id": db_doc.id,
            "filename": db_doc.filename,
            "category": db_doc.category,
            "confidence": db_doc.confidence,
            "model_name": db_doc.model_name,
            "raw_text": extracted_text,
            "extracted_name": db_doc.extracted_name,
            "extracted_id": db_doc.extracted_id,
            "upload_date": db_doc.upload_date.isoformat(),
            "status": db_doc.status
        }
    except Exception as e:
        db.rollback()
        print(f"Critical error in upload: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

@router.get("/")
async def list_documents(db: Session = Depends(get_db)):
    return db.query(DBDocument).order_by(DBDocument.upload_date.desc()).all()

@analytics_router.get("/analytics")
async def get_analytics(db: Session = Depends(get_db)):
    status_counts = db.query(DBDocument.status, func.count(DBDocument.id)).group_by(DBDocument.status).all()
    stats = {(s[0] or "pending"): s[1] for s in status_counts}
    
    category_counts = db.query(DBDocument.category, func.count(DBDocument.id)).group_by(DBDocument.category).all()
    categories = {c[0]: c[1] for c in category_counts}
    
    today = datetime.utcnow().date()
    trend = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        count = db.query(func.count(DBDocument.id)).filter(func.date(DBDocument.upload_date) == day).scalar()
        trend.append({"date": day.strftime("%b %d"), "count": count})
        
    return {
        "stats": stats,
        "categories": categories,
        "trend": trend,
        "total": sum(stats.values())
    }

@analytics_router.get("/search/")
async def search_documents(q: str = "", category: str = None, start_date: str = None, end_date: str = None, db: Session = Depends(get_db)):
    results = SearchService.search(db, q, category, start_date, end_date)
    return results

@analytics_router.post("/bulk-approve")
async def bulk_approve(doc_ids: list[int], db: Session = Depends(get_db)):
    db.query(DBDocument).filter(DBDocument.id.in_(doc_ids)).update({"status": "approved"}, synchronize_session=False)
    db.commit()
    return {"message": f"Successfully approved {len(doc_ids)} documents"}

@analytics_router.post("/bulk-delete")
async def bulk_delete(doc_ids: list[int], db: Session = Depends(get_db)):
    docs = db.query(DBDocument).filter(DBDocument.id.in_(doc_ids)).all()
    for doc in docs:
        if os.path.exists(doc.file_path):
            os.remove(doc.file_path)
        db.delete(doc)
    db.commit()
    return {"message": f"Successfully deleted {len(docs)} documents"}

# ─── DYNAMIC ROUTES (/{doc_id} catch-all MUST come last) ───

@router.get("/{doc_id:int}")
async def get_document(doc_id: int, db: Session = Depends(get_db)):
    doc = db.query(DBDocument).filter(DBDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

@router.get("/{doc_id:int}/file")
async def get_document_file(doc_id: int, db: Session = Depends(get_db)):
    from fastapi.responses import FileResponse
    import mimetypes
    
    doc = db.query(DBDocument).filter(DBDocument.id == doc_id).first()
    if not doc or not os.path.exists(doc.file_path):
        raise HTTPException(status_code=404, detail="File not found")
        
    mime_type, _ = mimetypes.guess_type(doc.file_path)
    return FileResponse(doc.file_path, media_type=mime_type or "application/octet-stream")

@router.delete("/{doc_id:int}")
async def delete_document(doc_id: int, db: Session = Depends(get_db)):
    doc = db.query(DBDocument).filter(DBDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)
        
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully"}

@router.post("/{doc_id:int}/approve")
async def approve_document(doc_id: int, request: dict = Body({}), db: Session = Depends(get_db)):
    doc = db.query(DBDocument).filter(DBDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if "edited_text" in request and request["edited_text"] is not None:
        doc.raw_text = request["edited_text"]
    if "extracted_name" in request:
        doc.extracted_name = request["extracted_name"]
    if "extracted_id" in request:
        doc.extracted_id = request["extracted_id"]
    if "category" in request and request["category"]:
        doc.category = request["category"]
        
    doc.status = "approved"
    db.commit()
    return {"message": f"Document {doc_id} approved", "id": doc_id}
