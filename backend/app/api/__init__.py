from fastapi import APIRouter
from app.api.documents import router as doc_router
from app.api.documents import analytics_router

router = APIRouter()

# Analytics routes MUST be included first (before /{doc_id} catch-all in doc_router)
router.include_router(analytics_router, prefix="/documents", tags=["analytics"])
router.include_router(doc_router, prefix="/documents", tags=["documents"])
