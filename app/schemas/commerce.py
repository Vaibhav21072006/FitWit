"""
FitWit — Commerce & Stylist Schemas
"""
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class ClothingItemOut(BaseModel):
    id: int
    name: str
    brand: str
    category: str
    subcategory: Optional[str] = "t-shirt"
    gender: str
    price: float
    rating: float
    reviews_count: int
    image_url: str
    available_sizes: List[str]
    colors: List[str]
    style: str
    skin_tone_match: List[str]
    in_stock: bool
    fit_type: Optional[str] = "regular"
    fabric: Optional[str] = "cotton"
    pattern: Optional[str] = "solid"
    texture: Optional[str] = "smooth"
    sleeve_length: Optional[str] = "long"
    neck_type: Optional[str] = "crew"
    garment_length: Optional[str] = "regular"
    waist_type: Optional[str] = "mid-rise"
    stretchability: Optional[str] = "medium"
    silhouette: Optional[str] = "straight"
    mask_url: Optional[str] = None
    garment_landmarks: Optional[Dict[str, Any]] = None
    estimated_3d_properties: Optional[Dict[str, Any]] = None
    size_measurements: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

# Alias for convenience
CatalogItem = ClothingItemOut

class WalletAddRequest(BaseModel):
    amount: float

class WalletResponse(BaseModel):
    balance: float
    credits: Optional[float] = None
    user_id: int

class TransactionOut(BaseModel):
    id: int
    user_id: int
    amount: float
    type: str
    description: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True

class PurchaseRequest(BaseModel):
    item_id: int
    size_selected: str

class PurchaseOut(BaseModel):
    id: int
    user_id: int
    item_id: int
    price_paid: float
    size_selected: str
    purchased_at: datetime
    item: Optional[ClothingItemOut] = None

    class Config:
        from_attributes = True

class WardrobeSaveRequest(BaseModel):
    item_id: int

class WardrobeItemOut(BaseModel):
    id: int
    user_id: int
    item_id: int
    saved_at: datetime
    item: Optional[ClothingItemOut] = None

    class Config:
        from_attributes = True

class StylistRecommendRequest(BaseModel):
    occasion: Optional[str] = "casual"
    skin_tone: Optional[str] = None
    max_price: Optional[float] = None
    gender: Optional[str] = None
    measurements: Optional[Dict[str, Any]] = None

class OutfitPiece(BaseModel):
    slot: str
    item: ClothingItemOut
    size_suggestion: Optional[str] = "M"

class OutfitRecommendation(BaseModel):
    title: str
    description: str
    occasion: str
    pieces: List[OutfitPiece]
    total_price: float
    style_score: int
    tips: List[str]

class StylistRecommendResponse(BaseModel):
    outfits: List[OutfitRecommendation]
    ai_note: Optional[str] = None
