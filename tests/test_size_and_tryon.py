"""
FitWit — Size Recommendation and Virtual Try-On Test Suite
"""
import pytest
from app.services.size_recommendation_service import calculate_size_recommendation
from app.services.virtual_tryon_service import generate_virtual_tryon
from app.services.garment_intelligence_service import analyze_garment, encode_image_b64
import numpy as np
import cv2


def test_size_recommendation():
    # User with Chest 100cm, Waist 84cm, Shoulders 45cm
    user_m = {
        "chest_cm": 98.0,
        "waist_cm": 82.0,
        "hip_cm": 99.0,
        "shoulder_width_cm": 44.5,
        "height_cm": 176.0
    }
    rec = calculate_size_recommendation(
        user_measurements=user_m,
        garment_category="top",
        garment_fit_type="regular",
        fabric_stretchability="medium"
    )
    assert rec["recommended_size"] in ["M", "L"]
    assert rec["confidence"] >= 70
    assert len(rec["all_sizes"]) >= 5


def test_garment_analysis():
    img = np.zeros((400, 300, 3), dtype=np.uint8)
    cv2.rectangle(img, (50, 50), (250, 350), (120, 40, 180), -1)
    b64 = encode_image_b64(img)

    profile = analyze_garment(b64, name="Silk Evening Top", category="top")
    assert profile["name"] == "Silk Evening Top"
    assert profile["category"] == "top"
    assert "dominant_colors" in profile
    assert len(profile["dominant_colors"]) > 0
    assert "garment_landmarks" in profile
    assert len(profile["embedding_vector"]) == 512


def test_virtual_tryon_generation():
    product_data = {
        "id": 1,
        "name": "Silk Satin Trench Coat",
        "category": "outerwear",
        "fabric": "silk"
    }
    user_m = {
        "height_cm": 175.0,
        "shoulder_width_cm": 44.0,
        "chest_cm": 96.0,
        "waist_cm": 80.0,
        "hip_cm": 98.0,
        "torso_length_cm": 52.0,
        "inseam_cm": 78.0
    }
    res = generate_virtual_tryon(
        product_data=product_data,
        user_measurements=user_m,
        selected_size="M",
        render_quality="ultra"
    )
    assert res["success"] is True
    assert res["try_on_image"].startswith("data:image/")
    assert res["quality_metrics"]["qc_passed"] is True
    assert res["quality_metrics"]["quality_score"] > 0.90
    assert res["processing_time_sec"] > 0.0
