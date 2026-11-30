"""
FitWit — ML Pipeline API Route
POST /api/ml/body-measurements  — Accepts a camera frame, runs MediaPipe Pose on backend,
                                   returns calibrated body measurements with confidence scores.

This endpoint is used for the HD Try-On pipeline to get precise server-side measurements
from a captured camera frame.
"""

import logging
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger("fitwit.ml_pipeline")

router = APIRouter(prefix="/ml", tags=["ML Pipeline"])


class MeasurementRequest(BaseModel):
    frame_b64: str           # base64-encoded camera frame (JPEG or PNG, may have data: prefix)
    user_height_cm: Optional[float] = None   # user-supplied height for calibration
    include_landmarks: bool = False          # whether to return raw landmark data


class MeasurementResponse(BaseModel):
    success: bool
    measurement_source: str       # 'mediapipe_calibrated' | 'mediapipe_proportional' | 'fallback'
    calibration_method: Optional[str]
    user_height_cm: Optional[float]
    measurements: dict
    overall_confidence: float
    error: Optional[str] = None


@router.post("/body-measurements", response_model=MeasurementResponse)
async def estimate_body_measurements(request: MeasurementRequest):
    """
    Run MediaPipe Pose on a captured camera frame and return body measurements.
    Uses the same landmark-based calibration as the frontend BodyMeasurementEstimator.
    """
    try:
        from app.services.body_scan_service import (
            decode_image_b64,
            _MEDIAPIPE_READY,
            mp_pose
        )
        import numpy as np
        import math

        if not _MEDIAPIPE_READY:
            raise HTTPException(
                status_code=503,
                detail="MediaPipe Pose not available on server. Ensure mediapipe is installed."
            )

        img = decode_image_b64(request.frame_b64)
        h, w = img.shape[:2]

        # Run MediaPipe Pose inference
        import cv2
        import mediapipe as mp
        mp_pose_solution = mp.solutions.pose

        with mp_pose_solution.Pose(
            static_image_mode=True,
            model_complexity=1,
            min_detection_confidence=0.5
        ) as pose:
            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            results = pose.process(img_rgb)

        if not results or not results.pose_landmarks:
            return MeasurementResponse(
                success=False,
                measurement_source='fallback',
                calibration_method=None,
                user_height_cm=request.user_height_cm,
                measurements={},
                overall_confidence=0.0,
                error='No person detected in the provided frame. Ensure full body is visible.'
            )

        lm = results.pose_landmarks.landmark

        # MediaPipe landmark indices
        L_SHOULDER, R_SHOULDER = 11, 12
        L_ELBOW,    R_ELBOW    = 13, 14
        L_WRIST,    R_WRIST    = 15, 16
        L_HIP,      R_HIP      = 23, 24
        L_KNEE,     R_KNEE     = 25, 26
        L_ANKLE,    R_ANKLE    = 27, 28
        NOSE                   = 0

        def px_dist(a, b):
            return math.hypot((a.x - b.x) * w, (a.y - b.y) * h)

        ls = lm[L_SHOULDER];  rs = lm[R_SHOULDER]
        le = lm[L_ELBOW];     re = lm[R_ELBOW]
        lw = lm[L_WRIST];     rw = lm[R_WRIST]
        lh = lm[L_HIP];       rh = lm[R_HIP]
        la = lm[L_ANKLE];     ra = lm[R_ANKLE]
        nose = lm[NOSE]

        # Calibration: compute pixelsPerCm
        pixels_per_cm = None
        calibration_method = None
        height_cm = request.user_height_cm

        if height_cm and height_cm > 0:
            ankle_vis = max(la.visibility, ra.visibility)
            if ankle_vis >= 0.3:
                best_ankle = la if la.visibility >= ra.visibility else ra
                nose_y   = nose.y * h
                ankle_y  = best_ankle.y * h
                height_px = abs(ankle_y - nose_y)
                # Add ~7% for top-of-head above nose
                head_offset = height_px * 0.07
                total_height_px = height_px + head_offset
                pixels_per_cm = total_height_px / height_cm
                calibration_method = 'nose-ankle'
            else:
                # Use torso ratio as fallback
                shoulder_y = (ls.y + rs.y) / 2 * h
                hip_y      = (lh.y + rh.y) / 2 * h
                torso_px   = abs(hip_y - shoulder_y)
                # Torso is ~32% of standing height
                estimated_full_h = torso_px / 0.32
                pixels_per_cm = estimated_full_h / height_cm
                calibration_method = 'torso-ratio'

        def to_cm(pixels):
            return round(pixels / pixels_per_cm, 1) if pixels_per_cm else None

        # Shoulder width
        shoulder_px = px_dist(ls, rs)

        # Torso length (shoulder center → hip center)
        torso_px = math.hypot(
            ((ls.x + rs.x) / 2 - (lh.x + rh.x) / 2) * w,
            ((ls.y + rs.y) / 2 - (lh.y + rh.y) / 2) * h
        )

        # Hip width
        hip_px = px_dist(lh, rh)

        # Arm length (avg of both arms)
        left_arm_px  = px_dist(ls, le) + px_dist(le, lw)
        right_arm_px = px_dist(rs, re) + px_dist(re, rw)
        avg_arm_px   = (left_arm_px + right_arm_px) / 2

        # Inseam
        inseam_px = None
        ankle_vis = max(la.visibility, ra.visibility)
        if ankle_vis >= 0.3:
            best_ankle = la if la.visibility >= ra.visibility else ra
            best_hip   = lh if lh.visibility >= rh.visibility else rh
            inseam_px  = px_dist(best_hip, best_ankle)

        # Critical landmark visibility
        upper_vis = min(ls.visibility, rs.visibility)
        lower_vis = min(lh.visibility, rh.visibility)
        overall_conf = round((upper_vis + lower_vis) / 2 * (1.0 if pixels_per_cm else 0.6), 2)

        # Chest circumference estimate: frontal width × π/2 (semi-circumference)
        chest_frontal_px = shoulder_px * 0.88
        chest_cm = to_cm(chest_frontal_px * math.pi / 2) if pixels_per_cm else round(shoulder_px * 0.88 * math.pi / 2 / (w * 0.006), 1)

        measurements = {
            "shoulder_width_cm": to_cm(shoulder_px) or round(shoulder_px / (w * 0.006), 1),
            "chest_cm": chest_cm,
            "chest_note": "Circumference estimated from frontal view — accuracy ±4cm",
            "waist_cm": to_cm(hip_px * 0.84 * math.pi / 2) if pixels_per_cm else None,
            "waist_note": "Estimated from hip landmark ratio — limited frontal accuracy",
            "torso_length_cm": to_cm(torso_px) or round(torso_px / (h * 0.003), 1),
            "hip_cm": to_cm(hip_px * math.pi / 2) if pixels_per_cm else None,
            "hip_note": "Circumference estimated from frontal view — accuracy ±5cm",
            "arm_length_cm": to_cm(avg_arm_px) if pixels_per_cm else None,
            "inseam_cm": to_cm(inseam_px) if (pixels_per_cm and inseam_px) else None,
            "shoulder_visibility": round(upper_vis, 2),
            "hip_visibility": round(lower_vis, 2),
        }

        source = 'mediapipe_calibrated' if pixels_per_cm else 'mediapipe_proportional'

        return MeasurementResponse(
            success=True,
            measurement_source=source,
            calibration_method=calibration_method,
            user_height_cm=height_cm,
            measurements=measurements,
            overall_confidence=overall_conf
        )

    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Body measurement estimation failed: %s", exc)
        raise HTTPException(status_code=500, detail=f"Measurement estimation error: {str(exc)}")
