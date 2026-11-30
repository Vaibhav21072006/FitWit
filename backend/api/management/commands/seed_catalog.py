from django.core.management.base import BaseCommand
from api.models import ClothingItem

class Command(BaseCommand):
    help = 'Seeds database with high-resolution real fashion model studio photography items'

    def handle(self, *args, **options):
        ClothingItem.objects.all().delete()

        items = [
            {
                "name": "Haute Couture Silk Trench Coat",
                "category": "top",
                "gender": "women",
                "style": "formal",
                "price": 340.0,
                "image_url": "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
                "skin_tone_match": ["fair", "medium", "tan"],
                "available_sizes": ["S", "M", "L"],
                "in_stock": True
            },
            {
                "name": "Bespoke Velvet Tuxedo Blazer",
                "category": "top",
                "gender": "men",
                "style": "formal",
                "price": 380.0,
                "image_url": "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80",
                "skin_tone_match": ["light", "medium", "deep"],
                "available_sizes": ["M", "L", "XL"],
                "in_stock": True
            },
            {
                "name": "Draped Satin Evening Gown",
                "category": "dress",
                "gender": "women",
                "style": "party",
                "price": 420.0,
                "image_url": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80",
                "skin_tone_match": ["fair", "tan", "dark"],
                "available_sizes": ["XS", "S", "M"],
                "in_stock": True
            },
            {
                "name": "Minimalist Japanese Denim Jacket",
                "category": "top",
                "gender": "unisex",
                "style": "streetwear",
                "price": 260.0,
                "image_url": "https://images.unsplash.com/photo-1495105787522-5334e3ffa0ef?auto=format&fit=crop&w=800&q=80",
                "skin_tone_match": ["medium", "tan", "dark"],
                "available_sizes": ["S", "M", "L", "XL"],
                "in_stock": True
            },
            {
                "name": "Tailored High-Waist Trousers",
                "category": "bottom",
                "gender": "women",
                "style": "casual",
                "price": 190.0,
                "image_url": "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80",
                "skin_tone_match": ["fair", "light", "medium"],
                "available_sizes": ["XS", "S", "M", "L"],
                "in_stock": True
            },
            {
                "name": "Oversized Cashmere Knit Sweater",
                "category": "top",
                "gender": "unisex",
                "style": "casual",
                "price": 220.0,
                "image_url": "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80",
                "skin_tone_match": ["light", "medium", "tan"],
                "available_sizes": ["S", "M", "L"],
                "in_stock": True
            },
            {
                "name": "Structured Double-Breasted Overcoat",
                "category": "top",
                "gender": "men",
                "style": "formal",
                "price": 450.0,
                "image_url": "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80",
                "skin_tone_match": ["medium", "tan", "dark"],
                "available_sizes": ["M", "L", "XL"],
                "in_stock": True
            },
            {
                "name": "Sculpted Silk Cocktail Dress",
                "category": "dress",
                "gender": "women",
                "style": "party",
                "price": 310.0,
                "image_url": "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80",
                "skin_tone_match": ["fair", "medium", "deep"],
                "available_sizes": ["XS", "S", "M"],
                "in_stock": True
            }
        ]

        for item in items:
            ClothingItem.objects.create(**item)

        self.stdout.write(self.style.SUCCESS(f"Successfully seeded {len(items)} real model fashion items!"))
