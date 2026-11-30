"""
FitWit — Fashion Recommendation Router
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional, List

from app.database import get_db
from app.dependencies import get_current_user, get_optional_current_user
from app.models.user import User
from app.models.ai_models import UserBodyProfile
from app.schemas.commerce import ClothingItemOut
from app.services.fashion_recommendation_service import get_personalized_recommendations, create_curated_outfit

router = APIRouter()


@router.get("", response_model=List[ClothingItemOut])
def get_recommendations(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    """
    Returns tailored garment recommendations matching the user's
    body shape, skin undertone, and style preferences.
    """
    body_shape = "rectangle"
    skin_tone = "medium"
    style_pref = "formal"

    if current_user:
        skin_tone = current_user.skin_tone or "medium"
        profile = db.query(UserBodyProfile).filter(UserBodyProfile.user_id == current_user.id).first()
        if profile:
            body_shape = profile.body_shape or "rectangle"
        if current_user.preferences and isinstance(current_user.preferences, dict):
            style_pref = current_user.preferences.get("preferred_styles", ["formal"])[0]

    res = get_personalized_recommendations(
        db=db,
        body_shape=body_shape,
        skin_tone=skin_tone,
        style_preference=style_pref,
        limit=8
    )
    return res["recommended_products"]


@router.get("/outfit/{product_id}")
def get_outfit_look(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """Generates a complete multi-garment ensemble around a primary product."""
    body_shape = "rectangle"
    if current_user:
        profile = db.query(UserBodyProfile).filter(UserBodyProfile.user_id == current_user.id).first()
        if profile:
            body_shape = profile.body_shape or "rectangle"

    return create_curated_outfit(db, product_id, body_shape)
