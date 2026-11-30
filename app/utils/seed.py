"""
FitWit — Seed Catalog Data with Rich AI Garment Attributes
"""
from sqlalchemy.orm import Session
from sqlalchemy import inspect, text
from app.database import SessionLocal, engine, Base
from app.models.catalog import ClothingItem

DEMO_ITEMS = [
    {
        "id": 1,
        "name": "Ethereal Silk Trench Coat",
        "brand": "FitWit Atelier",
        "category": "outerwear",
        "subcategory": "coat",
        "gender": "unisex",
        "price": 320.0,
        "rating": 4.9,
        "reviews_count": 88,
        "image_url": "https://images.unsplash.com/photo-1544441893-675973e31985?w=800&auto=format&fit=crop",
        "mask_url": "/garments/silk_trench.png",
        "available_sizes": ["XS", "S", "M", "L", "XL"],
        "colors": ["Deep Violet", "Champagne Gold", "Obsidian"],
        "style": "formal",
        "skin_tone_match": ["fair", "light", "medium", "tan", "deep", "dark"],
        "in_stock": True,
        "fit_type": "relaxed",
        "fabric": "silk",
        "pattern": "solid",
        "texture": "lustrous",
        "sleeve_length": "long",
        "neck_type": "lapel",
        "garment_length": "long",
        "waist_type": "mid-rise",
        "stretchability": "low",
        "silhouette": "structured",
        "garment_landmarks": {"collar": [0.5, 0.16], "left_shoulder": [0.26, 0.18], "right_shoulder": [0.74, 0.18], "left_waist": [0.32, 0.65], "right_waist": [0.68, 0.65], "bottom_hem": [0.5, 0.92]},
        "estimated_3d_properties": {"cloth_thickness_mm": 1.4, "drape_stiffness": 0.40, "specular_gloss": 0.35},
        "size_measurements": {
            "XS": {"chest": 92, "waist": 78, "length": 110, "shoulders": 42},
            "S":  {"chest": 100, "waist": 86, "length": 112, "shoulders": 44},
            "M":  {"chest": 108, "waist": 94, "length": 115, "shoulders": 47},
            "L":  {"chest": 116, "waist": 102, "length": 117, "shoulders": 49},
            "XL": {"chest": 124, "waist": 110, "length": 119, "shoulders": 51}
        }
    },
    {
        "id": 2,
        "name": "Velvet Sculpt Blazer",
        "brand": "Maison FitWit",
        "category": "outerwear",
        "subcategory": "blazer",
        "gender": "women",
        "price": 280.0,
        "rating": 4.8,
        "reviews_count": 64,
        "image_url": "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format&fit=crop",
        "mask_url": "/garments/velvet_blazer.png",
        "available_sizes": ["S", "M", "L"],
        "colors": ["Midnight Blue", "Emerald Green", "Burgundy"],
        "style": "party",
        "skin_tone_match": ["medium", "tan", "deep", "dark"],
        "in_stock": True,
        "fit_type": "fitted",
        "fabric": "velvet",
        "pattern": "solid",
        "texture": "plush",
        "sleeve_length": "long",
        "neck_type": "notch",
        "garment_length": "regular",
        "waist_type": "mid-rise",
        "stretchability": "low",
        "silhouette": "fitted",
        "garment_landmarks": {"collar": [0.5, 0.14], "left_shoulder": [0.28, 0.16], "right_shoulder": [0.72, 0.16], "left_waist": [0.34, 0.60], "right_waist": [0.66, 0.60], "bottom_hem": [0.5, 0.78]},
        "estimated_3d_properties": {"cloth_thickness_mm": 2.2, "drape_stiffness": 0.70, "specular_gloss": 0.18},
        "size_measurements": {
            "S":  {"chest": 92, "waist": 74, "length": 72, "shoulders": 41},
            "M":  {"chest": 98, "waist": 80, "length": 74, "shoulders": 43},
            "L":  {"chest": 106, "waist": 88, "length": 76, "shoulders": 45}
        }
    },
    {
        "id": 3,
        "name": "Oversized Cashmere Knit",
        "brand": "FitWit Studio",
        "category": "top",
        "subcategory": "sweater",
        "gender": "unisex",
        "price": 190.0,
        "rating": 4.7,
        "reviews_count": 112,
        "image_url": "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop",
        "mask_url": "/garments/cashmere_knit.png",
        "available_sizes": ["XS", "S", "M", "L", "XL", "XXL"],
        "colors": ["Cream", "Charcoal", "Camel"],
        "style": "casual",
        "skin_tone_match": ["fair", "light", "medium", "tan", "deep", "dark"],
        "in_stock": True,
        "fit_type": "oversized",
        "fabric": "cashmere",
        "pattern": "solid",
        "texture": "brushed",
        "sleeve_length": "long",
        "neck_type": "crew",
        "garment_length": "regular",
        "waist_type": "mid-rise",
        "stretchability": "high",
        "silhouette": "boxy",
        "garment_landmarks": {"collar": [0.5, 0.12], "left_shoulder": [0.22, 0.18], "right_shoulder": [0.78, 0.18], "left_waist": [0.28, 0.65], "right_waist": [0.72, 0.65], "bottom_hem": [0.5, 0.82]},
        "estimated_3d_properties": {"cloth_thickness_mm": 1.8, "drape_stiffness": 0.30, "specular_gloss": 0.10},
        "size_measurements": {
            "XS": {"chest": 96, "waist": 90, "length": 68, "shoulders": 46},
            "S":  {"chest": 104, "waist": 98, "length": 70, "shoulders": 48},
            "M":  {"chest": 112, "waist": 106, "length": 73, "shoulders": 51},
            "L":  {"chest": 120, "waist": 114, "length": 75, "shoulders": 53},
            "XL": {"chest": 128, "waist": 122, "length": 77, "shoulders": 55},
            "XXL":{"chest": 136, "waist": 130, "length": 79, "shoulders": 57}
        }
    },
    {
        "id": 4,
        "name": "Tailored High-Waist Trousers",
        "brand": "FitWit Atelier",
        "category": "bottom",
        "subcategory": "trousers",
        "gender": "women",
        "price": 160.0,
        "rating": 4.8,
        "reviews_count": 45,
        "image_url": "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=800&auto=format&fit=crop",
        "available_sizes": ["XS", "S", "M", "L"],
        "colors": ["Black", "Ivory", "Taupe"],
        "style": "formal",
        "skin_tone_match": ["fair", "light", "medium", "tan", "deep", "dark"],
        "in_stock": True,
        "fit_type": "fitted",
        "fabric": "wool",
        "pattern": "solid",
        "texture": "smooth",
        "sleeve_length": "sleeveless",
        "neck_type": "crew",
        "garment_length": "long",
        "waist_type": "high-rise",
        "stretchability": "low",
        "silhouette": "straight",
        "garment_landmarks": {"left_waist": [0.35, 0.10], "right_waist": [0.65, 0.10], "bottom_hem": [0.5, 0.95]},
        "estimated_3d_properties": {"cloth_thickness_mm": 1.1, "drape_stiffness": 0.55, "specular_gloss": 0.12},
        "size_measurements": {
            "XS": {"waist": 66, "hips": 90, "length": 100, "inseam": 75},
            "S":  {"waist": 72, "hips": 96, "length": 102, "inseam": 77},
            "M":  {"waist": 78, "hips": 102, "length": 104, "inseam": 79},
            "L":  {"waist": 86, "hips": 110, "length": 106, "inseam": 80}
        }
    },
    {
        "id": 5,
        "name": "Minimalist Japanese Denim Jacket",
        "brand": "FitWit Street",
        "category": "outerwear",
        "subcategory": "jacket",
        "gender": "men",
        "price": 210.0,
        "rating": 4.9,
        "reviews_count": 98,
        "image_url": "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&auto=format&fit=crop",
        "mask_url": "/garments/denim_jacket.png",
        "available_sizes": ["S", "M", "L", "XL"],
        "colors": ["Raw Indigo", "Washed Black"],
        "style": "casual",
        "skin_tone_match": ["fair", "light", "medium", "tan", "deep", "dark"],
        "in_stock": True,
        "fit_type": "regular",
        "fabric": "denim",
        "pattern": "solid",
        "texture": "ribbed",
        "sleeve_length": "long",
        "neck_type": "collar",
        "garment_length": "regular",
        "waist_type": "mid-rise",
        "stretchability": "non-stretch",
        "silhouette": "structured",
        "garment_landmarks": {"collar": [0.5, 0.15], "left_shoulder": [0.24, 0.18], "right_shoulder": [0.76, 0.18], "left_waist": [0.30, 0.65], "right_waist": [0.70, 0.65], "bottom_hem": [0.5, 0.80]},
        "estimated_3d_properties": {"cloth_thickness_mm": 2.5, "drape_stiffness": 0.85, "specular_gloss": 0.08},
        "size_measurements": {
            "S":  {"chest": 102, "waist": 94, "length": 68, "shoulders": 45},
            "M":  {"chest": 110, "waist": 102, "length": 70, "shoulders": 48},
            "L":  {"chest": 118, "waist": 110, "length": 73, "shoulders": 50},
            "XL": {"chest": 126, "waist": 118, "length": 75, "shoulders": 52}
        }
    },
    {
        "id": 6,
        "name": "Fluid Satin Evening Gown",
        "brand": "Maison FitWit",
        "category": "dress",
        "subcategory": "gown",
        "gender": "women",
        "price": 420.0,
        "rating": 5.0,
        "reviews_count": 52,
        "image_url": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&auto=format&fit=crop",
        "mask_url": "/garments/couture_gown.png",
        "available_sizes": ["XS", "S", "M", "L"],
        "colors": ["Emerald", "Midnight Obsidian", "Champagne"],
        "style": "party",
        "skin_tone_match": ["fair", "light", "medium", "tan", "deep", "dark"],
        "in_stock": True,
        "fit_type": "fitted",
        "fabric": "silk",
        "pattern": "solid",
        "texture": "satin",
        "sleeve_length": "sleeveless",
        "neck_type": "v-neck",
        "garment_length": "maxi",
        "waist_type": "high-rise",
        "stretchability": "medium",
        "silhouette": "a-line",
        "garment_landmarks": {"collar": [0.5, 0.20], "left_shoulder": [0.32, 0.20], "right_shoulder": [0.68, 0.20], "left_waist": [0.36, 0.48], "right_waist": [0.64, 0.48], "bottom_hem": [0.5, 0.98]},
        "estimated_3d_properties": {"cloth_thickness_mm": 0.9, "drape_stiffness": 0.25, "specular_gloss": 0.45},
        "size_measurements": {
            "XS": {"chest": 84, "waist": 64, "hips": 90, "length": 142},
            "S":  {"chest": 90, "waist": 70, "hips": 96, "length": 145},
            "M":  {"chest": 96, "waist": 76, "hips": 102, "length": 148},
            "L":  {"chest": 104, "waist": 84, "hips": 110, "length": 150}
        }
    }
]


def ensure_schema_synced():
    """Checks and adds missing columns if SQLite database has older schema."""
    inspector = inspect(engine)
    if "catalog" in inspector.get_table_names():
        columns = [c["name"] for c in inspector.get_columns("catalog")]
        required_cols = {
            "subcategory": "VARCHAR DEFAULT 't-shirt'",
            "fit_type": "VARCHAR DEFAULT 'regular'",
            "fabric": "VARCHAR DEFAULT 'cotton'",
            "pattern": "VARCHAR DEFAULT 'solid'",
            "texture": "VARCHAR DEFAULT 'smooth'",
            "sleeve_length": "VARCHAR DEFAULT 'long'",
            "neck_type": "VARCHAR DEFAULT 'crew'",
            "garment_length": "VARCHAR DEFAULT 'regular'",
            "waist_type": "VARCHAR DEFAULT 'mid-rise'",
            "stretchability": "VARCHAR DEFAULT 'medium'",
            "silhouette": "VARCHAR DEFAULT 'straight'",
            "mask_url": "TEXT",
            "garment_landmarks": "JSON",
            "estimated_3d_properties": "JSON",
            "size_measurements": "JSON",
            "embedding_vector": "JSON"
        }
        with engine.connect() as conn:
            for col, col_type in required_cols.items():
                if col not in columns:
                    try:
                        conn.execute(text(f"ALTER TABLE catalog ADD COLUMN {col} {col_type}"))
                        conn.commit()
                    except Exception:
                        pass


async def seed_catalog():
    """Seeds or updates catalog items with rich AI attributes."""
    ensure_schema_synced()
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        count = db.query(ClothingItem).count()
        if count == 0:
            for item_data in DEMO_ITEMS:
                item = ClothingItem(**item_data)
                db.add(item)
            db.commit()
            print(f"✅  Seeded {len(DEMO_ITEMS)} AI catalog items.")
        else:
            for item_data in DEMO_ITEMS:
                existing = db.query(ClothingItem).filter(ClothingItem.id == item_data["id"]).first()
                if existing:
                    for k, v in item_data.items():
                        setattr(existing, k, v)
                else:
                    item = ClothingItem(**item_data)
                    db.add(item)
            db.commit()
    except Exception as e:
        db.rollback()
        print(f"⚠️  Seed note: {e}")
    finally:
        db.close()
