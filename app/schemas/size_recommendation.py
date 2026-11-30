"""
FitWit — Size Recommendation Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


class SizeRecommendationRequest(BaseModel):
    product_id: int
    fit_preference: Optional[str] = "regular" # tight, fitted, regular, relaxed, oversized


class DimensionDelta(BaseModel):
    area: str # chest, waist, hips, length, shoulders
    body_cm: float
    garment_cm: float
    ease_cm: float
    status: str # snug, ideal, loose


class SizeOptionAnalysis(BaseModel):
    size: str
    confidence: int # 0-100
    fit_type: str   # Fitted, Regular, Relaxed, Oversized
    is_recommended: bool
    chest_ease_cm: float
    waist_ease_cm: float
    delta_breakdown: List[DimensionDelta]


class SizeRecommendationResponse(BaseModel):
    product_id: int
    product_name: str
    recommended_size: str
    confidence: int
    expected_fit: str
    fabric_stretch: str
    recommendation_note: str
    all_sizes: List[SizeOptionAnalysis]
