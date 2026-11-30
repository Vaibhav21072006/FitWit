"""
FitWit — User Body Profile Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class AnthropometricData(BaseModel):
    height_cm: float = Field(..., description="User height in centimeters")
    shoulder_width_cm: float = Field(..., description="Bi-acromial shoulder width in cm")
    chest_cm: float = Field(..., description="Chest/Bust circumference in cm")
    waist_cm: float = Field(..., description="Natural waist circumference in cm")
    hip_cm: float = Field(..., description="Maximum hip circumference in cm")
    arm_length_cm: float = Field(default=60.0, description="Shoulder to wrist arm length in cm")
    inseam_cm: float = Field(default=78.0, description="Crotch to ankle inseam in cm")
    torso_length_cm: float = Field(default=50.0, description="Neck base to hip joint in cm")
    neck_circumference_cm: Optional[float] = Field(default=38.0, description="Neck circumference in cm")
    thigh_circumference_cm: Optional[float] = Field(default=55.0, description="Upper thigh circumference in cm")


class BodyProfileResponse(BaseModel):
    id: Optional[int] = None
    user_id: Optional[int] = None
    measurements: AnthropometricData
    body_shape: str = Field(..., description="Classified shape: hourglass, rectangle, inverted_triangle, pear, apple")
    body_type: str = Field(default="mesomorph", description="Somatotype: ectomorph, mesomorph, endomorph")
    posture_score: float = Field(default=0.92, description="Posture alignment confidence 0-1")
    is_calibrated: bool = Field(default=True)
    calibration_method: str = Field(default="known_height")
    measurement_confidence: float = Field(default=0.90)
    scan_confidence: float = Field(default=0.88)
    pose_quality: float = Field(default=0.92)
    parametric_model_data: Optional[Dict[str, Any]] = None
    scanned_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UpdateBodyProfileRequest(BaseModel):
    height_cm: Optional[float] = None
    shoulder_width_cm: Optional[float] = None
    chest_cm: Optional[float] = None
    waist_cm: Optional[float] = None
    hip_cm: Optional[float] = None
    arm_length_cm: Optional[float] = None
    inseam_cm: Optional[float] = None
    torso_length_cm: Optional[float] = None
    neck_circumference_cm: Optional[float] = None
    thigh_circumference_cm: Optional[float] = None
    body_shape: Optional[str] = None
    body_type: Optional[str] = None
