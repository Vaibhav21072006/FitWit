"""
FitWit — Body Scanner Service (Unified Entrypoint)
Provides backward-compatible interface wrapping the production-grade
Computer Vision body scanning and size recommendation pipelines.
"""

from typing import Optional, Dict, Any
from app.services.body_scan_service import process_body_scan
from app.services.size_recommendation_service import calculate_size_recommendation


def scan_body(image_base64: str, known_height_cm: Optional[float] = 175.0) -> dict:
    """
    Main entrypoint for body scanning.
    Computes anthropometrics, body shape, confidence scores, and size recommendation.
    """
    scan_res = process_body_scan(image_base64, known_height_cm or 175.0)
    measurements = scan_res["measurements"]

    size_rec = calculate_size_recommendation(
        user_measurements=measurements,
        garment_category="top",
        garment_fit_type="regular"
    )

    return {
        "height_cm": measurements["height_cm"],
        "chest_cm": measurements["chest_cm"],
        "waist_cm": measurements["waist_cm"],
        "hips_cm": measurements["hip_cm"],
        "shoulders_cm": measurements["shoulder_width_cm"],
        "arm_length_cm": measurements["arm_length_cm"],
        "inseam_cm": measurements["inseam_cm"],
        "torso_length_cm": measurements["torso_length_cm"],
        "neck_circumference_cm": measurements["neck_circumference_cm"],
        "thigh_circumference_cm": measurements["thigh_circumference_cm"],
        "body_type": scan_res["body_type"],
        "body_shape": scan_res["body_shape"],
        "confidence": scan_res["scan_confidence"],
        "posture_score": scan_res["posture_score"],
        "size_recommendation": {
            "size": size_rec["recommended_size"],
            "confidence": size_rec["confidence"],
            "note": size_rec["recommendation_note"],
            "alternatives": [f"{opt['size']} ({opt['confidence']}%)" for opt in size_rec["all_sizes"] if opt["size"] != size_rec["recommended_size"]][:2]
        },
        "method": scan_res["method"]
    }

process_scan_image = scan_body
