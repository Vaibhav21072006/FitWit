"""
FitWit — Body & Skin Scanner Router
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.dependencies import get_optional_current_user
from app.models.user import User
from app.models.ai_models import UserBodyProfile
from app.schemas.scan import MeasureRequest, MeasureResult, SkinToneRequest, SkinToneResult
from app.services.scanner_service import process_scan_image
from app.services.skin_service import detect_skin_tone
from app.services.body_model_service import generate_parametric_body_model

router = APIRouter()

@router.post("/measure", response_model=MeasureResult)
def measure_body(
    req: MeasureRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    try:
        res = process_scan_image(req.image_base64, req.known_height_cm or 175.0)
        
        # If user is authenticated, automatically persist / update their body profile
        if current_user:
            profile = db.query(UserBodyProfile).filter(UserBodyProfile.user_id == current_user.id).first()
            if not profile:
                profile = UserBodyProfile(user_id=current_user.id)
                db.add(profile)

            profile.height_cm = res["height_cm"]
            profile.shoulder_width_cm = res["shoulders_cm"]
            profile.chest_cm = res["chest_cm"]
            profile.waist_cm = res["waist_cm"]
            profile.hip_cm = res["hips_cm"]
            profile.arm_length_cm = res.get("arm_length_cm", 62.0)
            profile.inseam_cm = res.get("inseam_cm", 78.0)
            profile.torso_length_cm = res.get("torso_length_cm", 52.0)
            profile.neck_circumference_cm = res.get("neck_circumference_cm", 38.0)
            profile.thigh_circumference_cm = res.get("thigh_circumference_cm", 56.0)
            profile.body_shape = res.get("body_shape", "rectangle")
            profile.body_type = res.get("body_type", "mesomorph")
            profile.posture_score = res.get("posture_score", 0.94)
            profile.measurement_confidence = res.get("confidence", 0.90)

            profile.parametric_model_data = generate_parametric_body_model({
                "height_cm": profile.height_cm,
                "shoulder_width_cm": profile.shoulder_width_cm,
                "chest_cm": profile.chest_cm,
                "waist_cm": profile.waist_cm,
                "hip_cm": profile.hip_cm,
                "arm_length_cm": profile.arm_length_cm,
                "inseam_cm": profile.inseam_cm,
                "torso_length_cm": profile.torso_length_cm,
                "neck_circumference_cm": profile.neck_circumference_cm,
                "thigh_circumference_cm": profile.thigh_circumference_cm
            }, profile.body_shape)

            current_user.measurements = res
            db.commit()

        return res
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/skin-tone", response_model=SkinToneResult)
def scan_skin_tone(
    req: SkinToneRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    try:
        res = detect_skin_tone(req.image_base64)
        if current_user:
            current_user.skin_tone = res.get("tone", "medium")
            db.commit()
        return res
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
