"""
FitWit — Garment Intelligence Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


class GarmentAnalysisRequest(BaseModel):
    image_base64: str
    name: Optional[str] = "Uploaded Garment"
    category: Optional[str] = "top"
    brand: Optional[str] = "FitWit Atelier"
    price: Optional[float] = 120.0


class GarmentProfileResponse(BaseModel):
    product_id: Optional[int]
    name: str
    category: str
    subcategory: str
    fit_type: str
    fabric: str
    pattern: str
    texture: str
    sleeve_length: str
    neck_type: str
    garment_length: str
    waist_type: str
    stretchability: str
    silhouette: str
    dominant_colors: List[str]
    garment_landmarks: Dict[str, Any]
    estimated_3d_properties: Dict[str, Any]
    mask_preview: Optional[str] = None
    embedding_dimension: int = 512
