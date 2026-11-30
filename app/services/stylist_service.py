"""
FitWit — AI Stylist Service
Rule-based outfit recommendation engine with optional LLM enhancement.
"""

import logging
import random
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session

from app.models.catalog import ClothingItem
from app.models.user import User
from app.schemas.commerce import (
    OutfitPiece, OutfitRecommendation, ClothingItemOut,
    StylistRecommendRequest, StylistRecommendResponse
)

logger = logging.getLogger("fitwit.stylist")

OCCASION_STYLES: Dict[str, List[str]] = {
    "casual":    ["casual", "streetwear"],
    "formal":    ["formal"],
    "party":     ["party", "streetwear"],
    "sport":     ["sport", "casual"],
    "ethnic":    ["ethnic", "formal"],
    "date":      ["casual", "party", "formal"],
    "office":    ["formal", "casual"],
    "beach":     ["casual", "sport"],
}

OCCASION_TIPS: Dict[str, List[str]] = {
    "casual":  [
        "Layer with a light jacket for cooler evenings.",
        "White sneakers elevate any casual look.",
        "Keep accessories minimal — one statement piece is enough.",
    ],
    "formal":  [
        "Ensure your clothes are freshly pressed.",
        "Match belt colour to your shoe colour.",
        "A pocket square adds sophistication without effort.",
    ],
    "party":   [
        "Experiment with bold colours — tonight is the night.",
        "Statement jewellery can transform a simple outfit.",
        "Comfort matters for dancing — choose the right footwear.",
    ],
    "sport":   [
        "Moisture-wicking fabrics keep you dry and comfortable.",
        "Compression wear improves circulation during intense workouts.",
        "Bright colours boost motivation!",
    ],
    "ethnic":  [
        "Coordinate with traditional footwear for a cohesive look.",
        "Traditional fabrics deserve careful handling — handwash where possible.",
        "Gold accents complement most ethnic palettes beautifully.",
    ],
    "date":    [
        "Dress for the venue — match formality to the setting.",
        "A subtle fragrance completes the look.",
        "Comfort helps confidence — choose what you love.",
    ],
    "office":  [
        "Invest in a good neutral blazer — it works for every meeting.",
        "Stick to a 3-colour rule for polished professionalism.",
        "Clean shoes make the strongest first impression.",
    ],
    "beach":   [
        "UV-protective fabrics are a smart investment.",
        "Bring a light cover-up for the transition from beach to café.",
        "Neutral tones don't show sand as obviously.",
    ],
}

OUTFIT_TITLES: Dict[str, List[str]] = {
    "casual":  ["Weekend Ready", "Street Comfort", "Everyday Edit"],
    "formal":  ["Power Suit", "Executive Edge", "Refined Classic"],
    "party":   ["Night Shift", "Golden Hour", "Midnight Fit"],
    "sport":   ["Peak Performance", "Active Edge", "Studio to Street"],
    "ethnic":  ["Heritage Luxe", "Festive Fusion", "Cultural Pride"],
    "date":    ["Golden Date", "Soft Luxe", "Date Night Edit"],
    "office":  ["Boardroom Boss", "9-to-5 Sharp", "Corporate Flex"],
    "beach":   ["Sun-Kissed", "Shore Vibes", "Coastal Cool"],
}

OUTFIT_DESCS: Dict[str, str] = {
    "casual":  "Effortlessly cool looks for everyday life.",
    "formal":  "Sharp, confident dressing for important occasions.",
    "party":   "Bold and expressive outfits that make you the room.",
    "sport":   "Performance wear that moves with you.",
    "ethnic":  "Celebrating heritage with contemporary flair.",
    "date":    "Thoughtfully curated looks that make an impression.",
    "office":  "Professional polish that commands respect.",
    "beach":   "Light, breezy styles for sun-soaked days.",
}


def _item_to_schema(item: ClothingItem) -> ClothingItemOut:
    return ClothingItemOut(
        id=item.id,
        name=item.name,
        brand=item.brand,
        category=item.category,
        gender=item.gender,
        price=item.price,
        rating=item.rating,
        reviews_count=item.reviews_count,
        image_url=item.image_url,
        available_sizes=item.available_sizes or [],
        colors=item.colors or [],
        style=item.style,
        skin_tone_match=item.skin_tone_match or [],
        in_stock=item.in_stock,
    )


def _score_item(item: ClothingItem, skin_tone: Optional[str], size: Optional[str]) -> int:
    score = 50
    if skin_tone and item.skin_tone_match and skin_tone.lower() in [s.lower() for s in item.skin_tone_match]:
        score += 25
    if size and item.available_sizes and size.upper() in [s.upper() for s in item.available_sizes]:
        score += 15
    return min(score, 100)


def _best_size(measurements: Optional[Dict], item: ClothingItem) -> Optional[str]:
    if not item.available_sizes:
        return "M"
    if not measurements:
        return item.available_sizes[0] if item.available_sizes else "M"

    from app.services.scanner_service import compute_size
    result = compute_size(
        measurements.get("chest_cm", 0),
        measurements.get("waist_cm", 0),
        measurements.get("height_cm", 0),
    )
    preferred = result["size"]
    if preferred in item.available_sizes:
        return preferred

    order = ["XS", "S", "M", "L", "XL", "XXL"]
    if preferred in order:
        idx = order.index(preferred)
        for delta in range(1, len(order)):
            for direction in [-1, 1]:
                cand_idx = idx + direction * delta
                if 0 <= cand_idx < len(order):
                    candidate = order[cand_idx]
                    if candidate in item.available_sizes:
                        return candidate
    return item.available_sizes[0]


def recommend_outfits(
    db: Session,
    user: User,
    req: StylistRecommendRequest
) -> StylistRecommendResponse:
    occasion = (req.occasion or "casual").lower()
    skin_tone = req.skin_tone or user.skin_tone or "medium"
    measurements = req.measurements or user.measurements
    max_price = req.max_price
    gender = req.gender

    styles = OCCASION_STYLES.get(occasion, ["casual"])

    query = db.query(ClothingItem).filter(
        ClothingItem.in_stock == True,
        ClothingItem.style.in_(styles),
    )
    if gender and gender.lower() != "all":
        query = query.filter(ClothingItem.gender.in_([gender.lower(), "unisex"]))
    if max_price:
        query = query.filter(ClothingItem.price <= max_price)

    all_items = query.all()

    # Fallback query if style query was too narrow
    if not all_items:
        query = db.query(ClothingItem).filter(ClothingItem.in_stock == True)
        if max_price:
            query = query.filter(ClothingItem.price <= max_price)
        all_items = query.all()

    tops    = [i for i in all_items if i.category == "top"]
    bottoms = [i for i in all_items if i.category == "bottom" or i.category == "dress"]
    shoes   = [i for i in all_items if i.category == "shoes"]

    if not shoes:
        shoes = db.query(ClothingItem).filter(ClothingItem.category == "shoes", ClothingItem.in_stock == True).all()

    if not tops:
        tops = all_items[:3]
    if not bottoms:
        bottoms = all_items[3:6] if len(all_items) >= 6 else all_items

    tops.sort(key=lambda i: _score_item(i, skin_tone, None), reverse=True)
    bottoms.sort(key=lambda i: _score_item(i, skin_tone, None), reverse=True)
    shoes.sort(key=lambda i: _score_item(i, skin_tone, None), reverse=True)

    outfits: List[OutfitRecommendation] = []
    titles = OUTFIT_TITLES.get(occasion, ["Styled Look"])
    tips   = OCCASION_TIPS.get(occasion, [])

    for i in range(min(3, len(tops))):
        top    = tops[i % len(tops)]
        bottom = bottoms[i % len(bottoms)]
        shoe   = shoes[i % len(shoes)] if shoes else None

        pieces: List[OutfitPiece] = [
            OutfitPiece(
                slot="top",
                item=_item_to_schema(top),
                size_suggestion=_best_size(measurements, top),
            ),
            OutfitPiece(
                slot="bottom",
                item=_item_to_schema(bottom),
                size_suggestion=_best_size(measurements, bottom),
            ),
        ]
        total = top.price + bottom.price

        if shoe:
            pieces.append(OutfitPiece(
                slot="shoes",
                item=_item_to_schema(shoe),
                size_suggestion=_best_size(measurements, shoe),
            ))
            total += shoe.price

        style_score = (
            _score_item(top, skin_tone, None) +
            _score_item(bottom, skin_tone, None)
        ) // 2

        outfits.append(OutfitRecommendation(
            title=titles[i % len(titles)],
            description=OUTFIT_DESCS.get(occasion, "A curated look for you."),
            occasion=occasion,
            pieces=pieces,
            total_price=total,
            style_score=style_score,
            tips=random.sample(tips, min(3, len(tips))) if tips else [],
        ))

    return StylistRecommendResponse(outfits=outfits, ai_note=None)


def calculate_item_score(db: Session, user: User, item_id: int) -> dict:
    item = db.query(ClothingItem).filter(ClothingItem.id == item_id).first()
    if not item:
        return {"item_id": item_id, "score": 50, "match_reasons": ["Default score"]}

    skin_tone = user.skin_tone or "medium"
    score = _score_item(item, skin_tone, None)
    reasons = []

    if skin_tone and item.skin_tone_match and skin_tone.lower() in [s.lower() for s in item.skin_tone_match]:
        reasons.append(f"Matches your {skin_tone} skin tone palette")
    reasons.append(f"Fits your preferred {item.style} style profile")

    return {"item_id": item_id, "score": score, "match_reasons": reasons}
