"""
FitWit — AI Stylist Router
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.commerce import StylistRecommendRequest, StylistRecommendResponse
from app.services.stylist_service import recommend_outfits, calculate_item_score

router = APIRouter()

@router.post("/recommend", response_model=StylistRecommendResponse)
def get_recommendations(
    req: StylistRecommendRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return recommend_outfits(db, current_user, req)

@router.get("/score/{item_id}")
def get_item_score(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return calculate_item_score(db, current_user, item_id)
