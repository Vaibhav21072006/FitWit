"""
FitWit — FastAPI Endpoints Test Suite
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app
import numpy as np
import cv2
import base64
import uuid

client = TestClient(app)


def get_dummy_b64():
    img = np.ones((400, 300, 3), dtype=np.uint8) * 120
    cv2.rectangle(img, (50, 50), (250, 350), (180, 140, 200), -1)
    _, buf = cv2.imencode(".jpg", img)
    return f"data:image/jpeg;base64,{base64.b64encode(buf).decode('utf-8')}"


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_catalog_list():
    res = client.get("/api/catalog/")
    if res.status_code == 404:
        res = client.get("/catalog/")
    assert res.status_code == 200
    items = res.json()
    assert isinstance(items, list)
    assert len(items) > 0


def test_body_scan_measure_endpoint():
    b64 = get_dummy_b64()
    res = client.post("/api/scan/measure", json={"image_base64": b64, "known_height_cm": 178.0})
    assert res.status_code == 200
    data = res.json()
    assert "chest_cm" in data
    assert "waist_cm" in data
    assert "body_type" in data
    assert "size_recommendation" in data


def test_authenticated_body_profile_flow():
    # Register unique user
    unique_email = f"user_{uuid.uuid4().hex[:8]}@fitwit.ai"
    reg_res = client.post("/api/auth/register", json={
        "name": "Alex Profile",
        "email": unique_email,
        "password": "SecurePassword123"
    })
    assert reg_res.status_code == 200
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Get initial profile
    profile_res = client.get("/api/body-profile", headers=headers)
    assert profile_res.status_code == 200
    assert profile_res.json()["body_shape"] == "rectangle"

    # Update body profile
    update_res = client.post("/api/body-profile", json={
        "height_cm": 182.0,
        "chest_cm": 102.0,
        "waist_cm": 84.0,
        "hip_cm": 100.0
    }, headers=headers)
    assert update_res.status_code == 200
    assert update_res.json()["measurements"]["chest_cm"] == 102.0


def test_tryon_generate_endpoint():
    res = client.post("/api/tryon/generate", json={
        "product_id": 1,
        "selected_size": "M",
        "render_quality": "ultra"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert "try_on_image" in data
    assert "quality_metrics" in data
    assert data["product_id"] == 1


def test_size_recommendation_endpoint():
    res = client.post("/api/size-recommendation", json={
        "product_id": 1,
        "fit_preference": "regular"
    })
    assert res.status_code == 200
    data = res.json()
    assert "recommended_size" in data
    assert "all_sizes" in data
    assert len(data["all_sizes"]) > 0


def test_recommendations_endpoint():
    res = client.get("/api/recommendations")
    assert res.status_code == 200
    items = res.json()
    assert isinstance(items, list)
