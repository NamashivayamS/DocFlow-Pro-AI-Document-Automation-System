from sqlalchemy.orm import Session
from app.models.document import Document
from sqlalchemy import or_

class SearchService:
    @staticmethod
    def search(db: Session, query: str = "", category: str = None, start_date: str = None, end_date: str = None):
        from datetime import datetime
        
        # Base query
        filters = []
        if query:
            filters.append(
                or_(
                    Document.filename.ilike(f"%{query}%"),
                    Document.category.ilike(f"%{query}%"),
                    Document.raw_text.ilike(f"%{query}%")
                )
            )
        
        if category and category != "All":
            filters.append(Document.category == category)
            
        if start_date:
            try:
                start_dt = datetime.fromisoformat(start_date)
                filters.append(Document.upload_date >= start_dt)
            except ValueError:
                pass
                
        if end_date:
            try:
                end_dt = datetime.fromisoformat(end_date)
                filters.append(Document.upload_date <= end_dt)
            except ValueError:
                pass

        results = db.query(Document).filter(*filters).order_by(Document.upload_date.desc()).all()
        return results
