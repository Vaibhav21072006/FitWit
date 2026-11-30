"""
FitWit — Intelligent Size Recommendation Engine
Hybrid rule-based + biomechanical ease sizing system.
Combines user body profile, garment size measurements, fabric elasticity,
and fit preferences to predict optimal size and fit confidence.
"""

from typing import Dict, Any, List, Optional
import math


# Default atelier sizing specifications if specific chart is not present
DEFAULT_SIZE_CHARTS = {
    "top": {
        "XS": {"chest": 84, "waist": 70, "length": 66, "shoulders": 40},
        "S":  {"chest": 92, "waist": 78, "length": 68, "shoulders": 42},
        "M":  {"chest": 100, "waist": 86, "length": 71, "shoulders": 45},
        "L":  {"chest": 108, "waist": 94, "length": 73, "shoulders": 47},
        "XL": {"chest": 116, "waist": 102, "length": 75, "shoulders": 49},
        "XXL":{"chest": 124, "waist": 110, "length": 77, "shoulders": 51},
    },
    "outerwear": {
        "XS": {"chest": 90, "waist": 76, "length": 74, "shoulders": 41},
        "S":  {"chest": 98, "waist": 84, "length": 76, "shoulders": 43},
        "M":  {"chest": 106, "waist": 92, "length": 79, "shoulders": 46},
        "L":  {"chest": 114, "waist": 100, "length": 81, "shoulders": 48},
        "XL": {"chest": 122, "waist": 108, "length": 83, "shoulders": 50},
        "XXL":{"chest": 130, "waist": 116, "length": 85, "shoulders": 52},
    },
    "bottom": {
        "XS": {"waist": 68, "hips": 88, "length": 98, "inseam": 74},
        "S":  {"waist": 74, "hips": 94, "length": 100, "inseam": 76},
        "M":  {"waist": 82, "hips": 100, "length": 102, "inseam": 78},
        "L":  {"waist": 90, "hips": 106, "length": 104, "inseam": 80},
        "XL": {"waist": 98, "hips": 112, "length": 106, "inseam": 81},
        "XXL":{"waist": 106, "hips": 118, "length": 108, "inseam": 82},
    },
    "dress": {
        "XS": {"chest": 82, "waist": 64, "hips": 88, "length": 110},
        "S":  {"chest": 88, "waist": 70, "hips": 94, "length": 112},
        "M":  {"chest": 96, "waist": 78, "hips": 102, "length": 115},
        "L":  {"chest": 104, "waist": 86, "hips": 110, "length": 117},
        "XL": {"chest": 112, "waist": 94, "hips": 118, "length": 119},
        "XXL":{"chest": 120, "waist": 102, "hips": 126, "length": 121},
    }
}


def calculate_size_recommendation(
    user_measurements: Dict[str, float],
    garment_category: str = "top",
    garment_name: str = "",
    garment_fit_type: str = "regular",
    fabric_stretchability: str = "medium",
    custom_size_chart: Optional[Dict[str, Dict[str, float]]] = None,
    fit_preference: str = "regular"
) -> Dict[str, Any]:
    """
    Computes precise size recommendation based on ease allowances.
    Returns:
    - recommended_size
    - confidence (0-100%)
    - expected_fit
    - delta breakdown across all available sizes
    """
    category_key = garment_category.lower()
    if category_key not in DEFAULT_SIZE_CHARTS:
        category_key = "top"

    size_chart = custom_size_chart or DEFAULT_SIZE_CHARTS[category_key]

    body_chest = user_measurements.get("chest_cm", 96.0)
    body_waist = user_measurements.get("waist_cm", 80.0)
    body_hips = user_measurements.get("hip_cm", 98.0)
    body_shoulders = user_measurements.get("shoulder_width_cm", 44.0)
    body_inseam = user_measurements.get("inseam_cm", 78.0)

    # Elasticity allowance offset
    stretch_offset = 0.0
    if fabric_stretchability == "high":
        stretch_offset = -3.0
    elif fabric_stretchability == "medium":
        stretch_offset = -1.5
    elif fabric_stretchability == "non-stretch":
        stretch_offset = 1.0

    # Fit preference target ease
    target_ease = {
        "tight": 2.0 + stretch_offset,
        "fitted": 4.5 + stretch_offset,
        "regular": 7.5 + stretch_offset,
        "relaxed": 11.0 + stretch_offset,
        "oversized": 15.0 + stretch_offset
    }.get(fit_preference.lower(), 7.5)

    size_evaluations = []

    for size_name, dimensions in size_chart.items():
        deltas = []
        scores = []

        # Chest evaluation
        if "chest" in dimensions:
            g_chest = dimensions["chest"]
            ease = g_chest - body_chest
            diff = abs(ease - target_ease)
            score = max(0.0, 1.0 - (diff / 12.0))
            scores.append((score, 0.45))
            status = "snug" if ease < 2.0 else "loose" if ease > 12.0 else "ideal"
            deltas.append({
                "area": "Chest/Bust",
                "body_cm": round(body_chest, 1),
                "garment_cm": round(g_chest, 1),
                "ease_cm": round(ease, 1),
                "status": status
            })

        # Waist evaluation
        if "waist" in dimensions:
            g_waist = dimensions["waist"]
            ease = g_waist - body_waist
            diff = abs(ease - target_ease)
            score = max(0.0, 1.0 - (diff / 10.0))
            scores.append((score, 0.35))
            status = "snug" if ease < 1.5 else "loose" if ease > 10.0 else "ideal"
            deltas.append({
                "area": "Waist",
                "body_cm": round(body_waist, 1),
                "garment_cm": round(g_waist, 1),
                "ease_cm": round(ease, 1),
                "status": status
            })

        # Hips evaluation
        if "hips" in dimensions:
            g_hips = dimensions["hips"]
            ease = g_hips - body_hips
            diff = abs(ease - target_ease)
            score = max(0.0, 1.0 - (diff / 10.0))
            scores.append((score, 0.35))
            status = "snug" if ease < 2.0 else "loose" if ease > 10.0 else "ideal"
            deltas.append({
                "area": "Hips",
                "body_cm": round(body_hips, 1),
                "garment_cm": round(g_hips, 1),
                "ease_cm": round(ease, 1),
                "status": status
            })

        # Shoulders evaluation
        if "shoulders" in dimensions:
            g_sh = dimensions["shoulders"]
            ease = g_sh - body_shoulders
            diff = abs(ease - 1.5) # Shoulders need ~1.5cm ease
            score = max(0.0, 1.0 - (diff / 5.0))
            scores.append((score, 0.20))
            deltas.append({
                "area": "Shoulders",
                "body_cm": round(body_shoulders, 1),
                "garment_cm": round(g_sh, 1),
                "ease_cm": round(ease, 1),
                "status": "ideal" if abs(ease - 1.5) < 2.0 else "tight" if ease < 0 else "wide"
            })

        # Weighted aggregate score
        total_weight = sum(w for _, w in scores)
        total_score = sum(s * w for s, w in scores) / total_weight if total_weight > 0 else 0.5
        conf = round(total_score * 100)

        # Fit interpretation
        avg_ease = (deltas[0]["ease_cm"] if deltas else 6.0)
        if avg_ease < 3.0:
            fit_type = "Fitted / Tailored"
        elif avg_ease < 8.0:
            fit_type = "Regular Fit"
        elif avg_ease < 14.0:
            fit_type = "Relaxed Fit"
        else:
            fit_type = "Oversized Fit"

        size_evaluations.append({
            "size": size_name,
            "confidence": conf,
            "fit_type": fit_type,
            "chest_ease_cm": next((d["ease_cm"] for d in deltas if d["area"] == "Chest/Bust"), 0.0),
            "waist_ease_cm": next((d["ease_cm"] for d in deltas if d["area"] == "Waist"), 0.0),
            "delta_breakdown": deltas,
            "is_recommended": False
        })

    # Pick highest scoring size
    size_evaluations.sort(key=lambda x: x["confidence"], reverse=True)
    best_option = size_evaluations[0]
    best_option["is_recommended"] = True

    # Generate personalized editorial fit note
    if best_option["confidence"] >= 88:
        fit_note = f"Exceptional anatomical match — size {best_option['size']} provides the tailored balance for your body profile with {fabric_stretchability} stretch."
    elif best_option["confidence"] >= 72:
        fit_note = f"Size {best_option['size']} is recommended. For a relaxed drape, sizing up to one size above is also viable."
    else:
        fit_note = f"Size {best_option['size']} provides the closest fit. Check ease measurements for your preferred silhouette."

    # Maintain original size order for response list
    order = ["XS", "S", "M", "L", "XL", "XXL"]
    ordered_evaluations = sorted(
        size_evaluations,
        key=lambda x: order.index(x["size"]) if x["size"] in order else 99
    )

    return {
        "recommended_size": best_option["size"],
        "confidence": best_option["confidence"],
        "expected_fit": best_option["fit_type"],
        "fabric_stretch": fabric_stretchability,
        "recommendation_note": fit_note,
        "all_sizes": ordered_evaluations
    }
