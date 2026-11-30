"""
FitWit — Parametric 3D Body Model Service
Generates lightweight parametric human body mesh representations,
skeleton joint graphs, and dimensional cross-sections from anthropometric data.
"""

import math
from typing import Dict, Any, List


def generate_parametric_body_model(measurements: Dict[str, float], body_shape: str = "rectangle") -> Dict[str, Any]:
    """
    Constructs a 3D parametric body representation including:
    - 3D joint skeleton (neck, shoulders, elbows, wrists, spine, hips, knees, ankles)
    - 3D body surface contours (Chest, Waist, Pelvis, Arms, Legs)
    - Morphological deformation coefficients
    """
    height = measurements.get("height_cm") or 175.0
    shoulders = measurements.get("shoulder_width_cm") or 44.0
    chest_c = measurements.get("chest_cm") or 96.0
    waist_c = measurements.get("waist_cm") or 80.0
    hip_c = measurements.get("hip_cm") or 98.0
    arm_len = measurements.get("arm_length_cm") or 62.0
    inseam = measurements.get("inseam_cm") or 78.0
    torso_len = measurements.get("torso_length_cm") or 52.0

    # Convert circumferences to semi-axes (a = width/2, b = depth/2)
    chest_r_x = (chest_c / (2 * math.pi)) * 1.15
    chest_r_z = (chest_c / (2 * math.pi)) * 0.85

    waist_r_x = (waist_c / (2 * math.pi)) * 1.10
    waist_r_z = (waist_c / (2 * math.pi)) * 0.90

    hip_r_x = (hip_c / (2 * math.pi)) * 1.18
    hip_r_z = (hip_c / (2 * math.pi)) * 0.82

    # Vertical landmarks relative to ground (Y = 0)
    y_ankle = 8.0
    y_knee = y_ankle + (inseam * 0.48)
    y_hip = y_ankle + inseam
    y_waist = y_hip + (torso_len * 0.38)
    y_chest = y_hip + (torso_len * 0.78)
    y_shoulder = y_hip + torso_len
    y_neck = y_shoulder + 8.0
    y_head = height

    # 3D Joint graph (X: Left/Right, Y: Up/Down, Z: Front/Back)
    joints_3d = {
        "head": [0.0, y_head, 0.0],
        "neck": [0.0, y_neck, 0.0],
        "spine_chest": [0.0, y_chest, -1.0],
        "spine_waist": [0.0, y_waist, 1.5],
        "pelvis": [0.0, y_hip, 0.0],
        "left_shoulder": [-shoulders / 2.0, y_shoulder, 0.0],
        "right_shoulder": [shoulders / 2.0, y_shoulder, 0.0],
        "left_elbow": [-shoulders / 2.0 - (arm_len * 0.45 * 0.3), y_shoulder - (arm_len * 0.45), 0.0],
        "right_elbow": [shoulders / 2.0 + (arm_len * 0.45 * 0.3), y_shoulder - (arm_len * 0.45), 0.0],
        "left_wrist": [-shoulders / 2.0 - (arm_len * 0.9 * 0.25), y_shoulder - (arm_len * 0.9), 0.0],
        "right_wrist": [shoulders / 2.0 + (arm_len * 0.9 * 0.25), y_shoulder - (arm_len * 0.9), 0.0],
        "left_hip_joint": [-hip_r_x * 0.75, y_hip, 0.0],
        "right_hip_joint": [hip_r_x * 0.75, y_hip, 0.0],
        "left_knee": [-hip_r_x * 0.7, y_knee, 0.5],
        "right_knee": [hip_r_x * 0.7, y_knee, 0.5],
        "left_ankle": [-hip_r_x * 0.65, y_ankle, 0.0],
        "right_ankle": [hip_r_x * 0.65, y_ankle, 0.0]
    }

    # Generate cross-sectional surface rings (16 points per cross section)
    def generate_ring(center_y: float, rx: float, rz: float, num_pts: int = 16) -> List[List[float]]:
        ring = []
        for i in range(num_pts):
            theta = (2 * math.pi * i) / num_pts
            x = round(rx * math.cos(theta), 2)
            z = round(rz * math.sin(theta), 2)
            ring.append([x, round(center_y, 2), z])
        return ring

    surface_cross_sections = {
        "shoulders": generate_ring(y_shoulder, shoulders / 2.0, 10.0),
        "chest": generate_ring(y_chest, chest_r_x, chest_r_z),
        "waist": generate_ring(y_waist, waist_r_x, waist_r_z),
        "hips": generate_ring(y_hip, hip_r_x, hip_r_z),
        "thigh_mid": generate_ring(y_knee + (y_hip - y_knee) * 0.5, hip_r_x * 0.45, hip_r_z * 0.45),
        "calf_mid": generate_ring(y_ankle + (y_knee - y_ankle) * 0.5, hip_r_x * 0.32, hip_r_z * 0.32),
    }

    # Shape morphing deformation metrics
    morph_coefficients = {
        "hourglass_factor": 1.15 if body_shape == "hourglass" else 1.0,
        "inverted_triangle_factor": 1.20 if body_shape == "inverted_triangle" else 1.0,
        "pear_factor": 1.18 if body_shape == "pear" else 1.0,
        "torso_curvature": round((chest_c - waist_c) / chest_c, 3),
        "hip_flare": round((hip_c - waist_c) / waist_c, 3),
    }

    return {
        "joints_3d": joints_3d,
        "surface_cross_sections": surface_cross_sections,
        "morph_coefficients": morph_coefficients,
        "proportions": {
            "shoulder_to_hip_ratio": round(shoulders / (hip_r_x * 2.0), 2),
            "waist_to_hip_ratio": round(waist_c / hip_c, 2),
            "leg_to_torso_ratio": round(inseam / torso_len, 2),
        }
    }
