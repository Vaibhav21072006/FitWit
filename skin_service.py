"""
FitWit — Skin Tone Detection Service
Uses OpenCV to extract dominant skin colour from a face/body image,
then classifies it into the six tone categories used by the frontend.
"""

import base64
import logging
import math
from typing import Tuple

import numpy as np

logger = logging.getLogger("fitwit.skin")

try:
    import cv2
    _CV2_AVAILABLE = True
except ImportError:
    _CV2_AVAILABLE = False
    logger.warning("OpenCV not installed. Skin detection will use default tone.")


# ── Skin tone definitions (matches frontend SKIN_DATA) ────────────────────────
TONE_DATA = {
    "fair":   {
        "label": "Fair",
        "hex_range": ((190, 210), (145, 165), (125, 145)),  # R, G, B
        "hex_example": "#f5dcc8",
        "palette": ["#2c3e50", "#8e44ad", "#2980b9", "#27ae60", "#c0392b"],
        "tip": "Cool jewel tones and deep blues complement your complexion beautifully.",
    },
    "light":  {
        "label": "Light",
        "hex_range": ((200, 220), (155, 175), (130, 150)),
        "hex_example": "#f0c8a0",
        "palette": ["#e74c3c", "#e67e22", "#16a085", "#8e44ad", "#2c3e50"],
        "tip": "Warm earth tones and soft pastels bring out your natural glow.",
    },
    "medium": {
        "label": "Medium",
        "hex_range": ((185, 210), (140, 165), (100, 130)),
        "hex_example": "#d4a574",
        "palette": ["#e67e22", "#c0392b", "#16a085", "#f39c12", "#8e44ad"],
        "tip": "Rich warm shades and bold colours work wonderfully for you.",
    },
    "tan":    {
        "label": "Tan",
        "hex_range": ((160, 190), (110, 145), (75, 110)),
        "hex_example": "#c68642",
        "palette": ["#d35400", "#c0392b", "#1abc9c", "#f1c40f", "#8e44ad"],
        "tip": "Vibrant warm tones and burnt oranges make your skin pop.",
    },
    "deep":   {
        "label": "Deep",
        "hex_range": ((120, 165), (75, 115), (50, 85)),
        "hex_example": "#8d5524",
        "palette": ["#f39c12", "#e74c3c", "#1abc9c", "#9b59b6", "#3498db"],
        "tip": "Bold jewel tones and bright accents create stunning contrast.",
    },
    "dark":   {
        "label": "Dark",
        "hex_range": ((60, 125), (35, 80), (20, 60)),
        "hex_example": "#5c3317",
        "palette": ["#f1c40f", "#e74c3c", "#1abc9c", "#e67e22", "#9b59b6"],
        "tip": "Bright yellows, teals, and electric hues create beautiful contrast.",
    },
}


def _decode_image(image_base64: str) -> np.ndarray:
    if "," in image_base64:
        image_base64 = image_base64.split(",", 1)[1]
    buf = np.frombuffer(base64.b64decode(image_base64), dtype=np.uint8)
    img = cv2.imdecode(buf, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image.")
    return img


def _extract_skin_pixels(img: np.ndarray) -> np.ndarray:
    """
    Extract pixels that fall within typical human skin colour range
    using YCrCb colour space (robust across lighting conditions).
    Returns an array of shape (N, 3) in BGR.
    """
    img_ycrcb = cv2.cvtColor(img, cv2.COLOR_BGR2YCrCb)
    # Skin range in YCrCb: Y(0-255), Cr(133-173), Cb(77-127)
    lower = np.array([0, 133, 77],  dtype=np.uint8)
    upper = np.array([255, 173, 127], dtype=np.uint8)
    mask = cv2.inRange(img_ycrcb, lower, upper)

    # Also apply HSV skin mask for cross-validation
    img_hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    lower_h = np.array([0, 20, 70],   dtype=np.uint8)
    upper_h = np.array([20, 255, 255], dtype=np.uint8)
    mask_hsv = cv2.inRange(img_hsv, lower_h, upper_h)

    combined = cv2.bitwise_and(mask, mask_hsv)

    # Morphological cleanup
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    combined = cv2.morphologyEx(combined, cv2.MORPH_OPEN,  kernel)
    combined = cv2.morphologyEx(combined, cv2.MORPH_CLOSE, kernel)

    skin_pixels = img[combined > 0]
    return skin_pixels


def _dominant_colour(pixels: np.ndarray, k: int = 3) -> Tuple[int, int, int]:
    """
    K-means clustering to find dominant colour.
    Returns (R, G, B).
    """
    if len(pixels) == 0:
        return (180, 130, 100)  # neutral fallback

    data = pixels.astype(np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 10, 1.0)
    k = min(k, len(pixels))
    _, labels, centers = cv2.kmeans(
        data, k, None, criteria, 10, cv2.KMEANS_PP_CENTERS
    )
    # Pick the largest cluster
    counts = np.bincount(labels.flatten())
    dominant_bgr = centers[np.argmax(counts)]
    b, g, r = int(dominant_bgr[0]), int(dominant_bgr[1]), int(dominant_bgr[2])
    return (r, g, b)


def _colour_distance(c1: Tuple[int, int, int], c2: Tuple[int, int, int]) -> float:
    return math.sqrt(sum((a - b) ** 2 for a, b in zip(c1, c2)))


def _classify_tone(r: int, g: int, b: int) -> Tuple[str, float]:
    """Map an RGB colour to the closest skin tone category."""
    best_tone = "medium"
    best_dist = float("inf")

    for tone, data in TONE_DATA.items():
        # Use midpoint of each channel range as representative colour
        rng = data["hex_range"]
        rep_r = (rng[0][0] + rng[0][1]) / 2
        rep_g = (rng[1][0] + rng[1][1]) / 2
        rep_b = (rng[2][0] + rng[2][1]) / 2
        dist = _colour_distance((r, g, b), (rep_r, rep_g, rep_b))
        if dist < best_dist:
            best_dist = dist
            best_tone = tone

    # Confidence: inverse of distance (max possible distance ~443)
    confidence = round(max(0.0, 1.0 - best_dist / 443.0), 2)
    return best_tone, confidence


def detect_skin_tone(image_base64: str) -> dict:
    """
    Main entry point for skin tone detection.
    Returns a dict compatible with SkinToneResult schema.
    """
    if not _CV2_AVAILABLE:
        # Fallback — return a neutral medium tone
        data = TONE_DATA["medium"]
        return {
            "tone":       "medium",
            "hex_color":  data["hex_example"],
            "palette":    data["palette"],
            "tip":        data["tip"],
            "confidence": 0.0,
        }

    try:
        img = _decode_image(image_base64)

        # Resize for speed (max dimension 640)
        h, w = img.shape[:2]
        if max(h, w) > 640:
            scale = 640 / max(h, w)
            img = cv2.resize(img, (int(w * scale), int(h * scale)))

        skin_pixels = _extract_skin_pixels(img)

        if len(skin_pixels) < 50:
            # Very few skin pixels — use mean of brightest region
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            _, thresh = cv2.threshold(gray, 100, 255, cv2.THRESH_BINARY)
            skin_pixels = img[thresh > 0]

        r, g, b = _dominant_colour(skin_pixels)
        hex_color = f"#{r:02x}{g:02x}{b:02x}"

        tone, confidence = _classify_tone(r, g, b)
        data = TONE_DATA[tone]

        return {
            "tone":       tone,
            "hex_color":  hex_color,
            "palette":    data["palette"],
            "tip":        data["tip"],
            "confidence": confidence,
        }

    except Exception as exc:
        logger.warning("Skin tone detection failed: %s", exc)
        data = TONE_DATA["medium"]
        return {
            "tone":       "medium",
            "hex_color":  data["hex_example"],
            "palette":    data["palette"],
            "tip":        data["tip"],
            "confidence": 0.0,
        }
