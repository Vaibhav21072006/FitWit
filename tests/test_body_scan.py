"""
FitWit — Body Scanning & Anthropometrics Test Suite
"""
import pytest
import numpy as np
import cv2
import base64
from app.services.body_scan_service import (
    process_body_scan,
    classify_body_shape,
    classify_somatotype,
    validate_image_quality,
    encode_image_b64
)
from app.services.body_model_service import generate_parametric_body_model


def create_dummy_body_image():
    # 640x480 test image with contrast
    img = np.ones((640, 480, 3), dtype=np.uint8) * 40
    # Draw simple silhouette
    cv2.ellipse(img, (240, 100), (30, 40), 0, 0, 360, (200, 180, 160), -1)
    cv2.rectangle(img, (200, 140), (280, 320), (200, 180, 160), -1)
    cv2.line(img, (215, 320), (215, 560), (200, 180, 160), 20)
    cv2.line(img, (265, 320), (265, 560), (200, 180, 160), 20)
    return encode_image_b64(img)


def test_validate_image_quality():
    good_img = np.ones((480, 640, 3), dtype=np.uint8) * 128
    val = validate_image_quality(good_img)
    assert val["is_valid"] is True
    assert val["lighting_score"] > 0.8

    dark_img = np.zeros((480, 640, 3), dtype=np.uint8)
    val_dark = validate_image_quality(dark_img)
    assert val_dark["is_valid"] is False


def test_classify_body_shape():
    # Hourglass
    assert classify_body_shape(44.0, 96.0, 70.0, 96.0) == "hourglass"
    # Inverted Triangle
    assert classify_body_shape(48.0, 108.0, 80.0, 90.0) == "inverted_triangle"
    # Pear
    assert classify_body_shape(38.0, 86.0, 76.0, 104.0) == "pear"
    # Apple
    assert classify_body_shape(42.0, 95.0, 100.0, 96.0) == "apple"
    # Rectangle
    assert classify_body_shape(44.0, 96.0, 84.0, 98.0) == "rectangle"


def test_process_body_scan():
    b64 = create_dummy_body_image()
    res = process_body_scan(b64, known_height_cm=180.0)
    
    assert "measurements" in res
    m = res["measurements"]
    assert m["height_cm"] == 180.0
    assert m["shoulder_width_cm"] > 35.0
    assert m["chest_cm"] > 70.0
    assert m["waist_cm"] > 55.0
    assert m["hip_cm"] > 75.0
    assert res["is_calibrated"] is True
    assert res["measurement_confidence"] > 0.80


def test_parametric_3d_body_model():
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
    model = generate_parametric_body_model(measurements, "rectangle")
    assert "joints_3d" in model
    assert "surface_cross_sections" in model
    assert "left_shoulder" in model["joints_3d"]
    assert "right_shoulder" in model["joints_3d"]
    assert len(model["surface_cross_sections"]["chest"]) == 16
