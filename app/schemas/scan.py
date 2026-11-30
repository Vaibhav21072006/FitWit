"""
FitWit — Body Scan & Skin Tone Schemas
"""
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class MeasureRequest(BaseModel):
    image_base64: str
    known_height_cm: Optional[float] = 175.0
    side_image_base64: Optional[str] = None

class SizeRecommendation(BaseModel):
    size: str
    confidence: int
    note: str
    alternatives: List[str]

class MeasureResult(BaseModel):
    height_cm: float
    chest_cm: float
    waist_cm: float
    hips_cm: float
    shoulders_cm: float
    arm_length_cm: Optional[float] = 60.0
    inseam_cm: Optional[float] = 78.0
    torso_length_cm: Optional[float] = 50.0
    neck_circumference_cm: Optional[float] = 38.0
    thigh_circumference_cm: Optional[float] = 55.0
    body_type: str
    body_shape: Optional[str] = "rectangle"
    confidence: float
    posture_score: Optional[float] = 0.94
    size_recommendation: SizeRecommendation
    method: str

class SkinToneRequest(BaseModel):
    image_base64: str

class SkinToneResult(BaseModel):
    tone: str
    hex_color: str
    palette: List[str]
    tip: str
    confidence: float
