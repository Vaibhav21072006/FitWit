from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    name = models.CharField(max_length=255, blank=True, null=True)
    google_id = models.CharField(max_length=255, unique=True, blank=True, null=True)
    picture = models.URLField(max_length=1000, blank=True, null=True)
    credits = models.FloatField(default=0.0)
    skin_tone = models.CharField(max_length=50, blank=True, null=True)
    measurements = models.JSONField(blank=True, null=True)
    preferences = models.JSONField(blank=True, null=True)

    def save(self, *args, **kwargs):
        if not self.name and self.username:
            self.name = self.username
        super().save(*args, **kwargs)


class ClothingItem(models.Model):
    name = models.CharField(max_length=255, db_index=True)
    brand = models.CharField(max_length=255, default="FitWit Atelier")
    category = models.CharField(max_length=100, db_index=True)  # top, bottom, dress, outerwear, shoes, accessory
    gender = models.CharField(max_length=50, default="unisex", db_index=True)  # men, women, unisex
    price = models.FloatField()
    rating = models.FloatField(default=4.8)
    reviews_count = models.IntegerField(default=42)
    image_url = models.URLField(max_length=1000)
    available_sizes = models.JSONField(default=list)
    colors = models.JSONField(default=list)
    style = models.CharField(max_length=100, default="casual", db_index=True)
    skin_tone_match = models.JSONField(default=list)
    in_stock = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} (${self.price})"


class Transaction(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="transactions")
    amount = models.FloatField()
    type = models.CharField(max_length=50)  # add, purchase, refund
    description = models.TextField(blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)


class Purchase(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="purchases")
    item = models.ForeignKey(ClothingItem, on_delete=models.CASCADE)
    price_paid = models.FloatField()
    size_selected = models.CharField(max_length=20)
    purchased_at = models.DateTimeField(auto_now_add=True)


class WardrobeItem(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="wardrobe_items")
    item = models.ForeignKey(ClothingItem, on_delete=models.CASCADE)
    saved_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'item')
