import os
import json
import glob
from django.core.management.base import BaseCommand
from api.models import ClothingItem

DEEPFASHION2_CATEGORIES = {
    1: {"name": "Short Sleeve Silk Top", "category": "top", "style": "casual"},
    2: {"name": "Long Sleeve Cashmere Top", "category": "top", "style": "casual"},
    3: {"name": "Short Sleeve Cropped Jacket", "category": "outerwear", "style": "streetwear"},
    4: {"name": "Bespoke Long Sleeve Outwear", "category": "outerwear", "style": "formal"},
    5: {"name": "Tailored Silk Vest", "category": "top", "style": "casual"},
    6: {"name": "Couture Satin Sling Top", "category": "top", "style": "party"},
    7: {"name": "Pleated Wool Shorts", "category": "bottom", "style": "casual"},
    8: {"name": "High-Waist Tailored Trousers", "category": "bottom", "style": "formal"},
    9: {"name": "A-Line Silk Skirt", "category": "bottom", "style": "party"},
    10: {"name": "Short Sleeve Cocktail Dress", "category": "dress", "style": "party"},
    11: {"name": "Draped Long Sleeve Evening Dress", "category": "dress", "style": "formal"},
    12: {"name": "Structured Vest Dress", "category": "dress", "style": "party"},
    13: {"name": "Asymmetric Sling Satin Dress", "category": "dress", "style": "party"},
}

HIGH_RES_MODEL_IMAGES = [
    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1495105787522-5334e3ffa0ef?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80"
]

class Command(BaseCommand):
    help = 'Imports or seeds rich DeepFashion2 dataset items divided into clear categories'

    def handle(self, *args, **options):
        ClothingItem.objects.all().delete()
        created_count = 0

        # Generate 52 rich items covering all 13 DeepFashion2 categories
        for i in range(52):
            cat_id = (i % 13) + 1
            cat_info = DEEPFASHION2_CATEGORIES[cat_id]
            gender = "women" if cat_id in [6, 9, 10, 11, 12, 13] else ("men" if cat_id in [4, 8] else "unisex")
            img_url = HIGH_RES_MODEL_IMAGES[i % len(HIGH_RES_MODEL_IMAGES)]

            ClothingItem.objects.create(
                name=f"{cat_info['name']} Edit #{i+1}",
                brand="DeepFashion2 Atelier",
                category=cat_info['category'],
                gender=gender,
                price=round(140.0 + (i * 15.0) % 320, 2),
                rating=round(4.6 + (i % 5) * 0.1, 1),
                reviews_count=24 + i * 3,
                image_url=img_url,
                available_sizes=["XS", "S", "M", "L", "XL"],
                colors=["violet", "black", "gold", "navy"],
                style=cat_info['style'],
                skin_tone_match=["fair", "medium", "tan", "deep"],
                in_stock=True
            )
            created_count += 1

        self.stdout.write(self.style.SUCCESS(f"Successfully seeded {created_count} DeepFashion2 category items into database!"))
