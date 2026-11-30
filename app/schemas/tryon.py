"""
FitWit — Virtual Try-On Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class TryOnGenerateRequest(BaseModel):
    product_id: int = Field(..., description="Target catalog product ID")
    selected_size: Optional[str] = Field(default="M", description="Garment size to simulate")
    user_image_base64: Optional[str] = Field(default=None, description="User selfie or body scan image (base64)")
    use_calibrated_profile: bool = Field(default=True, description="Whether to warp using stored 3D body measurements")
    paired_bottom_id: Optional[int] = Field(default=None, description="Optional bottom garment ID for multi-garment outfit")
    paired_outerwear_id: Optional[int] = Field(default=None, description="Optional jacket/coat ID for layering")
    render_quality: Optional[str] = Field(default="ultra", description="preview or ultra photorealistic")


class QualityControlMetrics(BaseModel):
    quality_score: float = Field(..., description="Overall synthesis realism 0-1")
    face_preservation_score: float = Field(..., description="Face & identity stability 0-1")
    boundary_continuity_score: float = Field(..., description="Garment edge alignment 0-1")
    texture_fidelity_score: float = Field(..., description="Print & logo retention 0-1")
    qc_passed: bool = Field(..., description="True if meets high fidelity threshold")


class TryOnGenerateResponse(BaseModel):
    success: bool
    session_id: str
    product_id: int
    product_name: str
    selected_size: str
    recommended_size: str
    fit_confidence: float
    expected_fit: str
    try_on_image: str  # Base64 or Data URI of generated photorealistic result
    quality_metrics: QualityControlMetrics
    processing_time_sec: float
    message: str


class LiveTryOnSessionRequest(BaseModel):
    product_id: int
    camera_width: Optional[int] = 640
    camera_height: Optional[int] = 480


class LiveTryOnSessionResponse(BaseModel):
    session_id: str
    product_id: int
    product_name: str
    category: str
    fabric: str
    mask_url: Optional[str]
    garment_landmarks: Dict[str, Any]
    drape_parameters: Dict[str, Any]
    target_fps: int = 30


class SaveLookRequest(BaseModel):
    title: Optional[str] = "Curated Atelier Look"
    primary_product_id: int
    paired_product_ids: Optional[List[int]] = []
    preview_image_url: str
    recommended_size: Optional[str] = "M"
    fit_score: Optional[float] = 0.94
    notes: Optional[str] = None


class SavedLookResponse(BaseModel):
    id: int
    user_id: int
    title: str
    primary_product_id: int
    paired_product_ids: List[int]
    preview_image_url: str
    recommended_size: str
    fit_score: float
    notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
