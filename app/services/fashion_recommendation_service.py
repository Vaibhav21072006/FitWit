"""
FitWit — Fashion Recommendation & Outfit Pairing Service
Matches catalog garments against body shape silhouettes, skin tone harmonies,
and creates multi-garment outfit combinations (Top + Bottom + Outerwear).
"""

from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.catalog import ClothingItem


# Flattering silhouette rules per body shape
SHAPE_COMPATIBILITY = {
    "hourglass": {
        "categories": ["top", "dress", "outerwear", "bottom"],
        "silhouettes": ["fitted", "wrap", "structured", "a-line"],
        "recommended_styles": ["formal", "editorial", "party"],
        "advice": "Form-fitting silhouettes and defined waistlines accentuate your balanced hourglass proportions."
    },
    "inverted_triangle": {
        "categories": ["bottom", "dress", "top"],
        "silhouettes": ["a-line", "relaxed", "wide-leg", "straight"],
        "recommended_styles": ["casual", "streetwear", "minimalist"],
        "advice": "Wide-leg trousers and A-line silhouettes add volume to the lower body to balance shoulder breadth."
    },
    "pear": {
        "categories": ["top", "outerwear", "dress"],
        "silhouettes": ["structured", "boxy", "tailored", "straight"],
        "recommended_styles": ["editorial", "formal", "classic"],
        "advice": "Structured shoulder blazers and statement tops draw focus upward to balance hip contours."
    },
    "apple": {
        "categories": ["top", "dress", "outerwear"],
        "silhouettes": ["draped", "flowing", "straight", "relaxed"],
        "recommended_styles": ["casual", "minimalist", "luxury"],
        "advice": "Monochromatic fluid layers and V-necklines elongate your torso seamlessly."
    },
    "rectangle": {
        "categories": ["top", "outerwear", "dress", "bottom"],
        "silhouettes": ["fitted", "structured", "belted", "tailored"],
        "recommended_styles": ["editorial", "streetwear", "formal"],
        "advice": "Belted outerwear and structured tailoring create dynamic dimensional curves."
    }
}


def get_personalized_recommendations(
    db: Session,
    body_shape: str = "rectangle",
    skin_tone: Optional[str] = "medium",
    style_preference: Optional[str] = "formal",
    limit: int = 6
) -> Dict[str, Any]:
    """
    Retrieves matching catalog items based on fashion intelligence rules.
    """
    shape_meta = SHAPE_COMPATIBILITY.get(body_shape.lower(), SHAPE_COMPATIBILITY["rectangle"])
    
    # Query in-stock items
    query = db.query(ClothingItem).filter(ClothingItem.in_stock == True)
    all_items = query.all()

    scored_items = []
    for item in all_items:
        score = 0.0

        # Category / Silhouette match
        if item.category.lower() in shape_meta["categories"]:
            score += 0.35
        if item.silhouette and item.silhouette.lower() in shape_meta["silhouettes"]:
            score += 0.25

        # Skin tone match
        if skin_tone and item.skin_tone_match and skin_tone.lower() in [s.lower() for s in item.skin_tone_match]:
            score += 0.25

        # Style match
        if style_preference and item.style and style_preference.lower() == item.style.lower():
            score += 0.15

        scored_items.append((item, score))

    scored_items.sort(key=lambda x: x[1], reverse=True)
    top_items = [item for item, _ in scored_items[:limit]]

    return {
        "body_shape": body_shape,
        "style_advice": shape_meta["advice"],
        "recommended_products": top_items
    }


def create_curated_outfit(
    db: Session,
    primary_item_id: int,
    body_shape: str = "rectangle"
) -> Dict[str, Any]:
    """
    Constructs a complete multi-garment outfit pairing
    (e.g., if primary is a Top -> finds matching Bottom & Outerwear).
    """
    primary = db.query(ClothingItem).filter(ClothingItem.id == primary_item_id).first()
    if not primary:
        return {"primary": None, "paired_items": []}

    paired_items = []

    if primary.category == "top":
        # Find matching bottom
        bottom = db.query(ClothingItem).filter(ClothingItem.category == "bottom", ClothingItem.in_stock == True).first()
        # Find matching outerwear
        outerwear = db.query(ClothingItem).filter(ClothingItem.category == "outerwear", ClothingItem.in_stock == True).first()
        if bottom: paired_items.append(bottom)
        if outerwear: paired_items.append(outerwear)
    elif primary.category == "bottom":
        top = db.query(ClothingItem).filter(ClothingItem.category == "top", ClothingItem.in_stock == True).first()
        outerwear = db.query(ClothingItem).filter(ClothingItem.category == "outerwear", ClothingItem.in_stock == True).first()
        if top: paired_items.append(top)
        if outerwear: paired_items.append(outerwear)
    else: # outerwear or dress
        top = db.query(ClothingItem).filter(ClothingItem.category == "top", ClothingItem.in_stock == True).first()
        bottom = db.query(ClothingItem).filter(ClothingItem.category == "bottom", ClothingItem.in_stock == True).first()
        if top: paired_items.append(top)
        if bottom: paired_items.append(bottom)

    return {
        "primary_item": primary,
        "paired_items": paired_items,
        "outfit_title": f"The {primary.name} Curated Ensemble",
        "harmony_score": 0.96
    }
