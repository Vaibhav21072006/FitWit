"""
FitWit — Virtual Try-On & Saved Looks Router
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.dependencies import get_current_user, get_optional_current_user
from app.models.user import User
from app.models.catalog import ClothingItem
from app.models.ai_models import UserBodyProfile, TryOnSession, TryOnResult, SavedLook
from app.schemas.tryon import (
    TryOnGenerateRequest,
    TryOnGenerateResponse,
    LiveTryOnSessionRequest,
    LiveTryOnSessionResponse,
    SaveLookRequest,
    SavedLookResponse,
    QualityControlMetrics
)
from app.services.virtual_tryon_service import generate_virtual_tryon
from app.services.size_recommendation_service import calculate_size_recommendation

router = APIRouter()


@router.post("/generate", response_model=TryOnGenerateResponse)
def generate_tryon(
    req: TryOnGenerateRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    """
    Generates high-fidelity photorealistic virtual try-on for a specific catalog product.
    Retains exact garment colors, textures, buttons, and logos.
    """
    # 1. Fetch exact product from database
    product = db.query(ClothingItem).filter(ClothingItem.id == req.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail=f"Product with ID {req.product_id} not found in catalog.")

    # 2. Retrieve user body measurements if available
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
    body_shape = "rectangle"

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
            body_shape = profile.body_shape or "rectangle"
        elif current_user.measurements:
            # Fallback to user.measurements json
            m = current_user.measurements
            measurements["height_cm"] = m.get("height_cm", 175.0)
            measurements["chest_cm"] = m.get("chest_cm", 96.0)
            measurements["waist_cm"] = m.get("waist_cm", 80.0)
            measurements["hip_cm"] = m.get("hips_cm", 98.0)
            measurements["shoulder_width_cm"] = m.get("shoulders_cm", 44.0)

    # 3. Calculate Recommended Size
    size_res = calculate_size_recommendation(
        user_measurements=measurements,
        garment_category=product.category,
        garment_fit_type=product.fit_type or "regular",
        fabric_stretchability=product.stretchability or "medium"
    )

    product_dict = {
        "id": product.id,
        "name": product.name,
        "category": product.category,
        "image_url": product.image_url,
        "mask_url": product.mask_url,
        "colors": product.colors,
        "fabric": product.fabric,
    }

    # 4. Generate AI Virtual Try-On
    tryon_res = generate_virtual_tryon(
        product_data=product_dict,
        user_measurements=measurements,
        body_shape=body_shape,
        user_image_base64=req.user_image_base64,
        selected_size=req.selected_size or size_res["recommended_size"],
        render_quality=req.render_quality or "ultra"
    )

    # 5. Persist Session & Result in Database
    try:
        session_rec = TryOnSession(
            session_id=tryon_res["session_id"],
            user_id=current_user.id if current_user else None,
            product_id=product.id,
            mode="high_quality",
            selected_size=req.selected_size or size_res["recommended_size"],
            status="completed"
        )
        db.add(session_rec)

        result_rec = TryOnResult(
            session_id=tryon_res["session_id"],
            user_id=current_user.id if current_user else None,
            product_id=product.id,
            output_image_url=tryon_res["try_on_image"][:255], # Summary ref
            recommended_size=size_res["recommended_size"],
            fit_confidence=round(size_res["confidence"] / 100.0, 2),
            expected_fit=size_res["expected_fit"],
            quality_score=tryon_res["quality_metrics"]["quality_score"],
            face_preservation_score=tryon_res["quality_metrics"]["face_preservation_score"],
            boundary_continuity_score=tryon_res["quality_metrics"]["boundary_continuity_score"],
            texture_fidelity_score=tryon_res["quality_metrics"]["texture_fidelity_score"],
            qc_passed=tryon_res["quality_metrics"]["qc_passed"],
            processing_time_sec=tryon_res["processing_time_sec"]
        )
        db.add(result_rec)
        db.commit()
    except Exception as e:
        db.rollback()

    return TryOnGenerateResponse(
        success=True,
        session_id=tryon_res["session_id"],
        product_id=product.id,
        product_name=product.name,
        selected_size=req.selected_size or size_res["recommended_size"],
        recommended_size=size_res["recommended_size"],
        fit_confidence=round(size_res["confidence"] / 100.0, 2),
        expected_fit=size_res["expected_fit"],
        try_on_image=tryon_res["try_on_image"],
        quality_metrics=QualityControlMetrics(**tryon_res["quality_metrics"]),
        processing_time_sec=tryon_res["processing_time_sec"],
        message="Photorealistic Virtual Try-On generated successfully."
    )


@router.post("/live-session", response_model=LiveTryOnSessionResponse)
def start_live_session(
    req: LiveTryOnSessionRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """
    Initializes a real-time live camera try-on session.
    Returns calibrated garment landmarks and drape parameters for low-latency client rendering.
    """
    product = db.query(ClothingItem).filter(ClothingItem.id == req.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    session_id = f"live_{uuid.uuid4().hex[:10]}"
    
    landmarks = product.garment_landmarks or {
        "collar": [0.5, 0.15],
        "left_shoulder": [0.25, 0.20],
        "right_shoulder": [0.75, 0.20],
        "left_waist": [0.30, 0.70],
        "right_waist": [0.70, 0.70],
        "bottom_hem": [0.50, 0.90]
    }

    drape_params = {
        "fabric": product.fabric or "cotton",
        "stiffness": 0.45,
        "damping": 0.85,
        "smoothing_factor": 0.12
    }

    return LiveTryOnSessionResponse(
        session_id=session_id,
        product_id=product.id,
        product_name=product.name,
        category=product.category,
        fabric=product.fabric or "silk",
        mask_url=product.mask_url or product.image_url,
        garment_landmarks=landmarks,
        drape_parameters=drape_params,
        target_fps=30
    )


@router.post("/looks/save", response_model=SavedLookResponse)
def save_look(
    req: SaveLookRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Saves a customized try-on look to the user's personal lookbook."""
    look = SavedLook(
        user_id=current_user.id,
        title=req.title or "Curated Atelier Look",
        primary_product_id=req.primary_product_id,
        paired_product_ids=req.paired_product_ids or [],
        preview_image_url=req.preview_image_url,
        recommended_size=req.recommended_size or "M",
        fit_score=req.fit_score or 0.94,
        notes=req.notes
    )
    db.add(look)
    db.commit()
    db.refresh(look)
    return look


@router.get("/looks", response_model=List[SavedLookResponse])
def get_user_looks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieves all saved looks for the current authenticated user."""
    return db.query(SavedLook).filter(SavedLook.user_id == current_user.id).order_by(SavedLook.created_at.desc()).all()
