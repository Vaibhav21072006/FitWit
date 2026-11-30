"""
FitWit — Size Recommendation Router
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.dependencies import get_current_user, get_optional_current_user
from app.models.user import User
from app.models.catalog import ClothingItem
from app.models.ai_models import UserBodyProfile
from app.schemas.size_recommendation import SizeRecommendationRequest, SizeRecommendationResponse, SizeOptionAnalysis, DimensionDelta
from app.services.size_recommendation_service import calculate_size_recommendation

router = APIRouter()


@router.post("", response_model=SizeRecommendationResponse)
def get_size_recommendation(
    req: SizeRecommendationRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    """
    Computes exact size recommendation and dimensional delta ease breakdown
    for a specific catalog product.
    """
    product = db.query(ClothingItem).filter(ClothingItem.id == req.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found in catalog.")

    measurements = {
        "height_cm": 175.0,
        "shoulder_width_cm": 44.0,
        "chest_cm": 96.0,
        "waist_cm": 80.0,
        "hip_cm": 98.0,
        "arm_length_cm": 62.0,
        "inseam_cm": 78.0,
        "torso_length_cm": 52.0,
    }

    if current_user:
        profile = db.query(UserBodyProfile).filter(UserBodyProfile.user_id == current_user.id).first()
        if profile:
            measurements = {
                "height_cm": profile.height_cm,
                "shoulder_width_cm": profile.shoulder_width_cm,
                "chest_cm": profile.chest_cm,
                "waist_cm": profile.waist_cm,
                "hip_cm": profile.hip_cm,
                "arm_length_cm": profile.arm_length_cm,
                "inseam_cm": profile.inseam_cm,
                "torso_length_cm": profile.torso_length_cm,
            }
        elif current_user.measurements:
            m = current_user.measurements
            measurements["height_cm"] = m.get("height_cm", 175.0)
            measurements["chest_cm"] = m.get("chest_cm", 96.0)
            measurements["waist_cm"] = m.get("waist_cm", 80.0)
            measurements["hip_cm"] = m.get("hips_cm", 98.0)
            measurements["shoulder_width_cm"] = m.get("shoulders_cm", 44.0)

    res = calculate_size_recommendation(
        user_measurements=measurements,
        garment_category=product.category,
        garment_name=product.name,
        garment_fit_type=product.fit_type or "regular",
        fabric_stretchability=product.stretchability or "medium",
        custom_size_chart=product.size_measurements,
        fit_preference=req.fit_preference or "regular"
    )

    all_sizes_objs = []
    for opt in res["all_sizes"]:
        deltas = [DimensionDelta(**d) for d in opt["delta_breakdown"]]
        all_sizes_objs.append(
            SizeOptionAnalysis(
                size=opt["size"],
                confidence=opt["confidence"],
                fit_type=opt["fit_type"],
                is_recommended=opt["is_recommended"],
                chest_ease_cm=opt["chest_ease_cm"],
                waist_ease_cm=opt["waist_ease_cm"],
                delta_breakdown=deltas
            )
        )

    return SizeRecommendationResponse(
        product_id=product.id,
        product_name=product.name,
        recommended_size=res["recommended_size"],
        confidence=res["confidence"],
        expected_fit=res["expected_fit"],
        fabric_stretch=res["fabric_stretch"],
        recommendation_note=res["recommendation_note"],
        all_sizes=all_sizes_objs
    )
