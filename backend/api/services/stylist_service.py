import random
from typing import List, Optional, Dict
from api.models import ClothingItem, User
from api.serializers import ClothingItemSerializer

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
    "casual":  ["Layer with a light jacket for cooler evenings.", "White sneakers elevate any casual look."],
    "formal":  ["Ensure your clothes are freshly pressed.", "Match belt colour to your shoe colour."],
    "party":   ["Experiment with bold colours — tonight is the night.", "Statement jewellery can transform an outfit."],
    "sport":   ["Moisture-wicking fabrics keep you dry.", "Bright colours boost motivation!"],
    "ethnic":  ["Coordinate with traditional footwear.", "Gold accents complement ethnic palettes."],
    "date":    ["Dress for the venue.", "Comfort helps confidence — choose what you love."],
    "office":  ["Invest in a neutral blazer.", "Clean shoes make the strongest first impression."],
    "beach":   ["UV-protective fabrics are a smart investment.", "Light cover-ups transition beach to café."],
}

OUTFIT_TITLES: Dict[str, List[str]] = {
    "casual":  ["Weekend Ready", "Street Comfort", "Everyday Edit"],
    "formal":  ["Power Suit", "Executive Edge", "Refined Classic"],
    "party":   ["Night Shift", "Golden Hour", "Midnight Fit"],
    "sport":   ["Peak Performance", "Active Edge"],
    "ethnic":  ["Heritage Luxe", "Festive Fusion"],
    "date":    ["Golden Date", "Soft Luxe"],
    "office":  ["Boardroom Boss", "9-to-5 Sharp"],
    "beach":   ["Sun-Kissed", "Coastal Cool"],
}

def recommend_outfits(user: Optional[User], data: dict) -> dict:
    occasion = data.get("occasion", "casual").lower()
    user_skin = getattr(user, 'skin_tone', None) if (user and hasattr(user, 'skin_tone')) else None
    skin_tone = data.get("skin_tone") or user_skin or "medium"
    max_price = data.get("max_price")

    styles = OCCASION_STYLES.get(occasion, ["casual"])

    query = ClothingItem.objects.filter(in_stock=True, style__in=styles)
    if max_price:
        query = query.filter(price__lte=max_price)

    all_items = list(query)
    if not all_items:
        all_items = list(ClothingItem.objects.filter(in_stock=True))

    tops = [i for i in all_items if i.category == "top"] or all_items[:2]
    bottoms = [i for i in all_items if i.category in ["bottom", "dress"]] or all_items[2:4]
    shoes = [i for i in all_items if i.category == "shoes"] or list(ClothingItem.objects.filter(category="shoes"))

    outfits = []
    titles = OUTFIT_TITLES.get(occasion, ["Styled Look"])
    tips = OCCASION_TIPS.get(occasion, ["Style with confidence!"])

    for i in range(min(3, max(1, len(tops)))):
        top = tops[i % len(tops)]
        bottom = bottoms[i % len(bottoms)]
        shoe = shoes[i % len(shoes)] if shoes else None

        pieces = [
            {"slot": "top", "item": ClothingItemSerializer(top).data, "size_suggestion": "M"},
            {"slot": "bottom", "item": ClothingItemSerializer(bottom).data, "size_suggestion": "M"}
        ]
        total = top.price + bottom.price

        if shoe:
            pieces.append({"slot": "shoes", "item": ClothingItemSerializer(shoe).data, "size_suggestion": "42"})
            total += shoe.price

        outfits.append({
            "title": titles[i % len(titles)],
            "description": f"Curated {occasion} look for your style.",
            "occasion": occasion,
            "pieces": pieces,
            "total_price": round(total, 2),
            "style_score": random.randint(85, 98),
            "tips": random.sample(tips, min(2, len(tips)))
        })

    return {"outfits": outfits, "ai_note": None}


def calculate_item_score(user: Optional[User], item_id: int) -> dict:
    try:
        item = ClothingItem.objects.get(id=item_id)
        skin_tone = (user.skin_tone if user else "medium") or "medium"
        matches = skin_tone in item.skin_tone_match
        return {
            "item_id": item_id,
            "score": 92 if matches else 78,
            "match_reasons": [
                f"Complements your {skin_tone} skin tone",
                f"Fits your preferred {item.style} style"
            ]
        }
    except ClothingItem.DoesNotExist:
        return {"item_id": item_id, "score": 50, "match_reasons": ["Default score"]}
