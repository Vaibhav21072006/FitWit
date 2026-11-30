"""
FitWit — AI Stylist Service
Rule-based outfit recommendation engine with optional LLM enhancement.
"""

import logging
import random
from typing import List, Optional, Dict
from sqlalchemy.orm import Session

from app.models.catalog import ClothingItem
from app.schemas.commerce import (
    OutfitPiece, OutfitRecommendation, ClothingItemOut
)

logger = logging.getLogger("fitwit.stylist")


# ── Occasion → compatible styles ──────────────────────────────────────────────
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
        style=item.style,
        description=item.description,
        price=item.price,
        image_url=item.image_url,
        badge=item.badge,
        sizes=item.sizes or [],
        recommended_tones=item.recommended_tones or [],
        colors=item.colors or [],
        occasions=item.occasions or [],
        category=item.category,
        in_stock=item.in_stock,
    )


def _score_item(
    item: ClothingItem,
    skin_tone: Optional[str],
    size: Optional[str],
) -> int:
    """Score 0-100 representing how well an item fits user's profile."""
    score = 50

    # Skin tone bonus
    if skin_tone and item.recommended_tones and skin_tone in item.recommended_tones:
        score += 25

    # Size availability bonus
    if size and item.sizes and size in item.sizes:
        score += 15

    # Badge bonus
    if item.badge == "hot":
        score += 5
    elif item.badge == "new":
        score += 3

    return min(score, 100)


def _best_size(measurements: Optional[Dict], item: ClothingItem) -> Optional[str]:
    """Pick the best available size for the user from an item's size list."""
    if not measurements or not item.sizes:
        return None

    from app.services.scanner_service import compute_size
    result = compute_size(
        measurements.get("chest_cm", 0),
        measurements.get("waist_cm", 0),
        measurements.get("height_cm", 0),
    )
    preferred = result["size"]
    if preferred in item.sizes:
        return preferred
    # Fallback: closest available
    order = ["XS", "S", "M", "L", "XL", "XXL"]
    if preferred in order:
        idx = order.index(preferred)
        for delta in range(1, len(order)):
            for direction in [-1, 1]:
                candidate = order[idx + direction * delta] if 0 <= idx + direction * delta < len(order) else None
                if candidate and candidate in item.sizes:
                    return candidate
    return item.sizes[0]


def recommend_outfits(
    db: Session,
    occasion: str,
    skin_tone: Optional[str] = None,
    measurements: Optional[Dict] = None,
    max_price: Optional[int] = None,
    n_outfits: int = 3,
) -> List[OutfitRecommendation]:
    """
    Core recommendation engine.
    Selects tops, bottoms, and shoes from the catalog and assembles outfits.
    """
    occasion = occasion.lower()
    styles = OCCASION_STYLES.get(occasion, ["casual"])

    # Pull candidates by style
    query = db.query(ClothingItem).filter(
        ClothingItem.in_stock == True,
        ClothingItem.style.in_(styles),
    )
    if max_price:
        query = query.filter(ClothingItem.price <= max_price)

    all_items = query.all()

    # Separate by category
    tops    = [i for i in all_items if i.category == "top"]
    bottoms = [i for i in all_items if i.category == "bottom"]
    shoes   = [i for i in all_items if i.category == "shoes"]

    # Also pull shoes from the full catalog (shoes work across styles)
    if not shoes:
        shoes = db.query(ClothingItem).filter(
            ClothingItem.category == "shoes",
            ClothingItem.in_stock == True,
        ).all()

    if not tops or not bottoms:
        # Graceful degradation: return whatever is available
        tops    = tops or all_items[:3]
        bottoms = bottoms or all_items[3:6]

    # Sort by relevance score
    tops.sort(    key=lambda i: _score_item(i, skin_tone, None), reverse=True)
    bottoms.sort( key=lambda i: _score_item(i, skin_tone, None), reverse=True)
    shoes.sort(   key=lambda i: _score_item(i, skin_tone, None), reverse=True)

    outfits: List[OutfitRecommendation] = []
    titles = OUTFIT_TITLES.get(occasion, ["Styled Look"])
    tips   = OCCASION_TIPS.get(occasion, [])

    for i in range(min(n_outfits, len(tops))):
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
                size_suggestion=None,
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

    return outfits


# ── Optional: LLM-enhanced tip via Anthropic Claude API ──────────────────────

async def ai_style_note(
    occasion: str,
    skin_tone: Optional[str],
    body_type: Optional[str],
) -> Optional[str]:
    """
    Generate a personalised AI note using the Anthropic API.
    Returns None if the API key is not configured or the call fails.
    """
    from app.config import settings
    if not settings.ANTHROPIC_API_KEY:
        return None

    try:
        import anthropic
        client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        prompt = (
            f"You are FitWit, an expert fashion stylist AI. "
            f"Give a single concise styling tip (max 2 sentences) for someone attending a {occasion} occasion. "
            f"Their skin tone is {skin_tone or 'medium'} and their body type is {body_type or 'mesomorph'}. "
            f"Be warm, specific, and actionable."
        )
        message = await client.messages.create(
            model="claude-opus-4-5",
            max_tokens=150,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text.strip()
    except Exception as exc:
        logger.warning("AI style note failed: %s", exc)
        return None
