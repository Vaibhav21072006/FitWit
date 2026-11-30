"""
FitWit — Virtual Fashion Studio API
FastAPI Backend — Production AI Virtual Try-On & Body Intelligence Platform
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.database import engine, Base
from app.config import settings
from app.routes import auth, users, scan, catalog, wallet, purchase, wardrobe, stylist, weather
from app.routes import tryon, body_profile, size_recommendation, garments, recommendations
from app.routes import ml_pipeline
from app.utils.seed import seed_catalog

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
)
logger = logging.getLogger("fitwit")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀  FitWit AI backend starting …")
    Base.metadata.create_all(bind=engine)
    await seed_catalog()
    logger.info("✅  Database & AI Catalog ready")
    yield
    logger.info("🛑  FitWit AI backend shutting down")


app = FastAPI(
    title="FitWit — AI Virtual Fashion Studio & Body Intelligence API",
    description=(
        "Production-grade backend for FitWit: MediaPipe 3D Body Scanning, "
        "Anthropometrics, Parametric Body Profiling, Catalog Garment Intelligence, "
        "Real-Time Camera & Photorealistic Virtual Try-On, Size Recommendation, "
        "and Personalized AI Styling."
    ),
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Include Routers (Standard & /api Prefixes for maximum client interoperability) ─
routers = [
    (auth.router, "/auth", ["Authentication"]),
    (users.router, "/users", ["Users"]),
    (scan.router, "/scan", ["Body & Skin Scanner"]),
    (body_profile.router, "/body-profile", ["Body Profile & 3D Model"]),
    (tryon.router, "/tryon", ["Virtual Try-On & Saved Looks"]),
    (size_recommendation.router, "/size-recommendation", ["Size Recommendation"]),
    (garments.router, "/garments", ["Garment Intelligence"]),
    (recommendations.router, "/recommendations", ["Personalized Fashion Recommendations"]),
    (catalog.router, "/catalog", ["Catalog"]),
    (wallet.router, "/wallet", ["Wallet"]),
    (purchase.router, "/purchase", ["Purchase"]),
    (wardrobe.router, "/wardrobe", ["Wardrobe"]),
    (stylist.router, "/stylist", ["AI Stylist"]),
    (weather.router, "/stylist", ["Weather Stylist"]),
    (ml_pipeline.router, "/ml", ["ML Pipeline"]),
]

for router_obj, prefix, tags in routers:
    app.include_router(router_obj, prefix=prefix, tags=tags)
    app.include_router(router_obj, prefix=f"/api{prefix}", tags=[f"API - {tags[0]}"])


@app.get("/health", tags=["System"])
async def health_check():
    return {
        "status": "ok",
        "app": "FitWit Fashion Studio & AI Try-On Engine",
        "version": "2.0.0",
        "ai_engine": "MediaPipe 3D + Thin-Plate Spline Draping + Biomechanical Sizing"
    }


@app.get("/", tags=["System"])
async def root():
    return {
        "message": "Welcome to the FitWit Production AI Virtual Fashion Studio API",
        "docs": "/docs",
        "health": "/health",
        "version": "2.0.0"
    }
