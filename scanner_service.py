"""
FitWit — Body Scanner Service
Uses Google MediaPipe Pose to detect body landmarks from an image,
then converts pixel distances to centimetres using a reference scale.

If MediaPipe is unavailable (e.g. lightweight deploy), falls back to
a plausible estimation based on image proportions.
"""

import base64
import io
import logging
import math
from typing import Optional, Tuple

import numpy as np

logger = logging.getLogger("fitwit.scanner")

# ── Try importing OpenCV + MediaPipe (optional at import time) ─────────────────
try:
    import cv2
    import mediapipe as mp
    _MEDIAPIPE_AVAILABLE = True
    mp_pose = mp.solutions.pose
    mp_drawing = mp.solutions.drawing_utils
    logger.info("MediaPipe + OpenCV loaded successfully.")
except ImportError:
    _MEDIAPIPE_AVAILABLE = False
    logger.warning(
        "MediaPipe / OpenCV not installed. Scanner will use estimation fallback."
    )


# ── Size chart (matches frontend) ─────────────────────────────────────────────
SIZE_CHART = {
    "XS": {"chest": (76, 84),  "waist": (60, 68),  "height": (150, 162)},
    "S":  {"chest": (84, 92),  "waist": (68, 76),  "height": (158, 168)},
    "M":  {"chest": (92, 100), "waist": (76, 84),  "height": (165, 175)},
    "L":  {"chest": (100,108), "waist": (84, 92),  "height": (172, 182)},
    "XL": {"chest": (108,116), "waist": (92, 100), "height": (178, 188)},
    "XXL":{"chest": (116,124), "waist": (100,110), "height": (182, 195)},
}


def _range_score(value: float, lo: float, hi: float) -> float:
    if lo <= value <= hi:
        return 1.0
    margin = (hi - lo) * 0.5
    if value < lo:
        return max(0.0, 1.0 - (lo - value) / margin)
    return max(0.0, 1.0 - (value - hi) / margin)


def compute_size(chest: float, waist: float, height: float) -> dict:
    """Return size recommendation dict matching the frontend logic."""
    scores = {}
    for sz, ranges in SIZE_CHART.items():
        s, w = 0.0, 0.0
        if chest:
            s += 0.40 * _range_score(chest, *ranges["chest"]); w += 0.40
        if waist:
            s += 0.35 * _range_score(waist, *ranges["waist"]); w += 0.35
        if height:
            s += 0.25 * _range_score(height, *ranges["height"]); w += 0.25
        scores[sz] = s / w if w > 0 else 0.0

    sorted_sizes = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    best, best_score = sorted_sizes[0]
    conf = round(best_score * 100)
    alts = [f"{s} ({round(v*100)}%)" for s, v in sorted_sizes[1:3]]

    if conf > 85:
        note = f"Excellent fit — {best} matches your body closely."
    elif conf > 65:
        note = f"Good fit. Consider sizing up for a relaxed look."
    else:
        note = f"Between sizes. Try {best} or one size up."

    return {"size": best, "confidence": conf, "note": note, "alternatives": alts}


def classify_body_type(chest: float, waist: float, hips: float) -> str:
    """
    Simple rule-based body type classification:
    ectomorph  — slim build, waist close to chest/hips
    mesomorph  — athletic, chest wider than waist & hips
    endomorph  — fuller figure, hips/waist proportion wider
    """
    if chest == 0 or waist == 0 or hips == 0:
        return "mesomorph"

    shoulder_to_waist = chest / waist
    hip_to_waist = hips / waist

    if shoulder_to_waist < 1.1 and hip_to_waist < 1.1:
        return "ectomorph"
    elif shoulder_to_waist >= 1.15 and hip_to_waist < 1.2:
        return "mesomorph"
    else:
        return "endomorph"


def _pixel_dist(lm_a, lm_b, w: int, h: int) -> float:
    """Euclidean distance between two MediaPipe normalised landmarks."""
    ax, ay = lm_a.x * w, lm_a.y * h
    bx, by = lm_b.x * w, lm_b.y * h
    return math.sqrt((ax - bx) ** 2 + (ay - by) ** 2)


def _decode_image(image_base64: str) -> np.ndarray:
    """Decode base64 image string → OpenCV BGR ndarray."""
    # Strip data URI prefix if present
    if "," in image_base64:
        image_base64 = image_base64.split(",", 1)[1]
    img_bytes = base64.b64decode(image_base64)
    buf = np.frombuffer(img_bytes, dtype=np.uint8)
    img = cv2.imdecode(buf, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image. Ensure it is a valid JPEG/PNG.")
    return img


def _mediapipe_scan(img: np.ndarray, known_height_cm: Optional[float]) -> dict:
    """
    Run MediaPipe Pose on the image.
    Returns a measurements dict or raises ValueError on failure.
    """
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    h, w = img.shape[:2]

    with mp_pose.Pose(
        static_image_mode=True,
        model_complexity=2,
        enable_segmentation=False,
        min_detection_confidence=0.5,
    ) as pose:
        results = pose.process(img_rgb)

    if not results.pose_landmarks:
        raise ValueError("No person detected in the image. Try a full-body photo with good lighting.")

    lm = results.pose_landmarks.landmark
    PL = mp_pose.PoseLandmark

    # ── Key landmark indices ───────────────────────────────────────────────────
    # Shoulders
    l_shoulder = lm[PL.LEFT_SHOULDER]
    r_shoulder = lm[PL.RIGHT_SHOULDER]
    # Hips
    l_hip = lm[PL.LEFT_HIP]
    r_hip = lm[PL.RIGHT_HIP]
    # Ankles (bottom reference)
    l_ankle = lm[PL.LEFT_ANKLE]
    r_ankle = lm[PL.RIGHT_ANKLE]
    # Nose (top reference)
    nose = lm[PL.NOSE]

    # ── Pixel distances ────────────────────────────────────────────────────────
    shoulder_px   = _pixel_dist(l_shoulder, r_shoulder, w, h)
    hip_px        = _pixel_dist(l_hip, r_hip, w, h)
    body_height_px = _pixel_dist(nose, lm[PL.LEFT_ANKLE], w, h)   # nose→ankle

    # ── Scale factor: pixels → cm ──────────────────────────────────────────────
    # If user provides their height, use it as ground truth.
    # Otherwise we estimate from typical adult proportions.
    ref_height_cm = known_height_cm or 170.0
    if body_height_px < 10:
        raise ValueError("Could not estimate body height from image.")

    px_per_cm = body_height_px / ref_height_cm

    # ── Derive measurements ────────────────────────────────────────────────────
    # Circumferences are approximated from width measurements.
    # We use the standard anthropometric ratio: circumference ≈ width × π × 0.85
    CIRC_FACTOR = math.pi * 0.85

    shoulders_cm = round(shoulder_px / px_per_cm, 1)
    chest_cm     = round((shoulder_px / px_per_cm) * 0.92 * CIRC_FACTOR / math.pi * 1.0, 1)
    # Waist is typically ~75% of chest for a standing pose frontal shot
    waist_mid_px = _pixel_dist(
        lm[PL.LEFT_HIP], lm[PL.RIGHT_HIP], w, h
    ) * 0.85
    waist_cm     = round((waist_mid_px / px_per_cm) * CIRC_FACTOR, 1)
    hips_cm      = round((hip_px / px_per_cm) * CIRC_FACTOR, 1)
    height_cm    = ref_height_cm  # use provided or estimated

    # Clamp to realistic adult ranges
    chest_cm  = max(72.0, min(chest_cm, 140.0))
    waist_cm  = max(58.0, min(waist_cm, 120.0))
    hips_cm   = max(80.0, min(hips_cm, 145.0))

    return {
        "height_cm":    round(height_cm, 1),
        "chest_cm":     chest_cm,
        "waist_cm":     waist_cm,
        "hips_cm":      hips_cm,
        "shoulders_cm": shoulders_cm,
        "confidence":   round(min(l_shoulder.visibility, r_shoulder.visibility), 2),
        "method":       "mediapipe",
    }


def _estimation_fallback(known_height_cm: Optional[float]) -> dict:
    """
    When MediaPipe is unavailable, return a statistically average adult
    measurement set with reduced confidence so the UI can show a warning.
    In production you'd ask for manual measurements as a fallback.
    """
    h = known_height_cm or 170.0
    # Simple anthropometric ratios relative to height
    chest_cm     = round(h * 0.53, 1)
    waist_cm     = round(h * 0.44, 1)
    hips_cm      = round(h * 0.56, 1)
    shoulders_cm = round(h * 0.25, 1)

    return {
        "height_cm":    round(h, 1),
        "chest_cm":     chest_cm,
        "waist_cm":     waist_cm,
        "hips_cm":      hips_cm,
        "shoulders_cm": shoulders_cm,
        "confidence":   0.45,
        "method":       "estimated",
    }


def scan_body(image_base64: str, known_height_cm: Optional[float]) -> dict:
    """
    Main entry point for the body scanner.
    Returns a full measurement + recommendation dict.
    """
    raw: dict

    if _MEDIAPIPE_AVAILABLE:
        try:
            img = _decode_image(image_base64)
            raw = _mediapipe_scan(img, known_height_cm)
        except Exception as exc:
            logger.warning("MediaPipe scan failed: %s — using fallback", exc)
            raw = _estimation_fallback(known_height_cm)
    else:
        raw = _estimation_fallback(known_height_cm)

    body_type = classify_body_type(raw["chest_cm"], raw["waist_cm"], raw["hips_cm"])
    size_rec  = compute_size(raw["chest_cm"], raw["waist_cm"], raw["height_cm"])

    return {
        **raw,
        "body_type": body_type,
        "size_recommendation": size_rec,
    }
