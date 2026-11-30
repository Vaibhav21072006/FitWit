"""
FitWit — Garment Intelligence Router
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.catalog import ClothingItem
from app.schemas.garment import GarmentAnalysisRequest, GarmentProfileResponse
from app.services.garment_intelligence_service import analyze_garment

router = APIRouter()


@router.post("/analyze", response_model=GarmentProfileResponse)
def analyze_catalog_garment(
    req: GarmentAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """
    Ingests and analyzes a new garment image.
    Extracts alpha mask, key landmark deformation anchors, color palette, and 512-d embeddings.
    """
    try:
        profile = analyze_garment(
            image_base64=req.image_base64,
            name=req.name or "Uploaded Atelier Garment",
            category=req.category or "top",
            brand=req.brand or "FitWit Atelier",
            price=req.price or 180.0
        )
        return GarmentProfileResponse(
            product_id=None,
            name=profile["name"],
            category=profile["category"],
            subcategory=profile["subcategory"],
            fit_type=profile["fit_type"],
            fabric=profile["fabric"],
            pattern=profile["pattern"],
            texture=profile["texture"],
            sleeve_length=profile["sleeve_length"],
            neck_type=profile["neck_type"],
            garment_length=profile["garment_length"],
            waist_type=profile["waist_type"],
            stretchability=profile["stretchability"],
            silhouette=profile["silhouette"],
            dominant_colors=profile["dominant_colors"],
            garment_landmarks=profile["garment_landmarks"],
            estimated_3d_properties=profile["estimated_3d_properties"],
            mask_preview=profile["mask_preview"],
            embedding_dimension=len(profile["embedding_vector"])
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Garment analysis failed: {str(e)}")


@router.get("/{id}/profile", response_model=GarmentProfileResponse)
def get_garment_profile(
    id: int,
    db: Session = Depends(get_db)
):
    """Retrieves the pre-computed AI garment profile and landmarks for a catalog product."""
    product = db.query(ClothingItem).filter(ClothingItem.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    return GarmentProfileResponse(
        product_id=product.id,
        name=product.name,
        category=product.category,
        subcategory=product.subcategory or "t-shirt",
        fit_type=product.fit_type or "regular",
        fabric=product.fabric or "cotton",
        pattern=product.pattern or "solid",
        texture=product.texture or "smooth",
        sleeve_length=product.sleeve_length or "long",
        neck_type=product.neck_type or "crew",
        garment_length=product.garment_length or "regular",
        waist_type=product.waist_type or "mid-rise",
        stretchability=product.stretchability or "medium",
        silhouette=product.silhouette or "straight",
        dominant_colors=product.colors or ["#08050e"],
        garment_landmarks=product.garment_landmarks or {},
        estimated_3d_properties=product.estimated_3d_properties or {},
        mask_preview=product.mask_url,
        embedding_dimension=512
    )
