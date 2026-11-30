"""
FitWit — AI Data Models
ORM models for UserBodyProfile, TryOnSession, TryOnResult, and SavedLook.
"""
from sqlalchemy import Column, Integer, String, Float, JSON, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class UserBodyProfile(Base):
    __tablename__ = "user_body_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, index=True, nullable=False)
    
    # Anthropometric Measurements (cm)
    height_cm = Column(Float, nullable=False, default=175.0)
    shoulder_width_cm = Column(Float, nullable=False, default=44.0)
    chest_cm = Column(Float, nullable=False, default=96.0)
    waist_cm = Column(Float, nullable=False, default=80.0)
    hip_cm = Column(Float, nullable=False, default=98.0)
    arm_length_cm = Column(Float, nullable=False, default=62.0)
    inseam_cm = Column(Float, nullable=False, default=78.0)
    torso_length_cm = Column(Float, nullable=False, default=52.0)
    neck_circumference_cm = Column(Float, nullable=True, default=38.0)
    thigh_circumference_cm = Column(Float, nullable=True, default=56.0)

    # Proportions & Classification
    body_shape = Column(String, default="rectangle")  # hourglass, rectangle, inverted_triangle, pear, apple
    body_type = Column(String, default="mesomorph")   # ectomorph, mesomorph, endomorph
    posture_score = Column(Float, default=0.92)       # 0.0 to 1.0

    # Calibration & Confidence
    is_calibrated = Column(Boolean, default=True)
    calibration_method = Column(String, default="known_height") # known_height, reference_garment, sensor
    calibration_scale_factor = Column(Float, default=1.0)
    measurement_confidence = Column(Float, default=0.91)
    scan_confidence = Column(Float, default=0.88)
    pose_quality = Column(Float, default=0.94)

    # 3D Parametric Mesh & Landmark References
    parametric_model_data = Column(JSON, nullable=True) # Joint landmarks, 3D mesh vertex offsets
    scanned_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class TryOnSession(Base):
    __tablename__ = "tryon_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=True)
    product_id = Column(Integer, ForeignKey("catalog.id"), index=True, nullable=False)
    mode = Column(String, default="high_quality")  # live_camera, high_quality, multi_garment
    selected_size = Column(String, default="M")
    status = Column(String, default="completed")   # pending, processing, completed, failed
    created_at = Column(DateTime, default=datetime.utcnow)


class TryOnResult(Base):
    __tablename__ = "tryon_results"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("tryon_sessions.session_id"), index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=True)
    product_id = Column(Integer, ForeignKey("catalog.id"), index=True, nullable=False)
    
    # Result Image & Metrics
    output_image_url = Column(Text, nullable=False) # Data URI or hosted URL
    recommended_size = Column(String, default="M")
    fit_confidence = Column(Float, default=0.92)
    expected_fit = Column(String, default="Regular Fit") # Fitted, Regular, Relaxed, Oversized
    
    # Quality Control Verification
    quality_score = Column(Float, default=0.95)
    face_preservation_score = Column(Float, default=0.98)
    boundary_continuity_score = Column(Float, default=0.94)
    texture_fidelity_score = Column(Float, default=0.96)
    qc_passed = Column(Boolean, default=True)
    processing_time_sec = Column(Float, default=1.2)

    created_at = Column(DateTime, default=datetime.utcnow)


class SavedLook(Base):
    __tablename__ = "saved_looks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    title = Column(String, default="Curated Atelier Look")
    primary_product_id = Column(Integer, ForeignKey("catalog.id"), nullable=False)
    paired_product_ids = Column(JSON, default=[]) # Array of product IDs (e.g. top + bottom + outerwear)
    preview_image_url = Column(Text, nullable=False)
    recommended_size = Column(String, default="M")
    fit_score = Column(Float, default=0.94)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
