"""
FitWit — Catalog ClothingItem Model
Rich AI garment attributes for realistic virtual try-on, size recommendation, and exact catalog matching.
"""
from sqlalchemy import Column, Integer, String, Float, JSON, Boolean, Text
from app.database import Base


class ClothingItem(Base):
    __tablename__ = "catalog"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    brand = Column(String, default="FitWit Atelier")
    category = Column(String, nullable=False, index=True) # top, bottom, outerwear, dress, footwear, accessory
    subcategory = Column(String, default="t-shirt", index=True) # jacket, blazer, coat, trousers, jeans, shirt, dress
    gender = Column(String, default="unisex", index=True) # men, women, unisex
    price = Column(Float, nullable=False)
    rating = Column(Float, default=4.8)
    reviews_count = Column(Integer, default=42)
    image_url = Column(String, nullable=False)
    available_sizes = Column(JSON, default=["XS", "S", "M", "L", "XL", "XXL"])
    colors = Column(JSON, default=["Black", "White", "Navy"])
    style = Column(String, default="casual", index=True)
    skin_tone_match = Column(JSON, default=["fair", "light", "medium", "tan", "deep", "dark"])
    in_stock = Column(Boolean, default=True)

    # ── AI Virtual Try-On & Catalog Intelligence Fields ─────────────────────────
    fit_type = Column(String, default="regular") # slim, regular, relaxed, oversized
    fabric = Column(String, default="cotton") # silk, cotton, wool, cashmere, velvet, denim, linen
    pattern = Column(String, default="solid") # solid, striped, plaid, floral, textured, graphic
    texture = Column(String, default="smooth") # smooth, ribbed, brushed, satin, matte, leather
    sleeve_length = Column(String, default="long") # sleeveless, short, three-quarter, long
    neck_type = Column(String, default="crew") # crew, v-neck, turtleneck, collar, lapel, notch
    garment_length = Column(String, default="regular") # crop, regular, long, knee, maxi
    waist_type = Column(String, default="mid-rise") # high-rise, mid-rise, low-rise
    stretchability = Column(String, default="medium") # non-stretch, low, medium, high
    silhouette = Column(String, default="straight") # fitted, straight, a-line, boxy, draped
    
    # Visual & Physics Assets
    mask_url = Column(Text, nullable=True) # Alpha segmentation mask URI
    garment_landmarks = Column(JSON, nullable=True) # Normalized 2D/3D points (collar, shoulders, sleeves, hem)
    estimated_3d_properties = Column(JSON, nullable=True) # Cloth thickness, drape coefficient, specular gloss
    size_measurements = Column(JSON, nullable=True) # { "S": {"chest": 92, "waist": 76, "length": 68}, ... }
    embedding_vector = Column(JSON, nullable=True) # 512-d normalized fashion feature vector
