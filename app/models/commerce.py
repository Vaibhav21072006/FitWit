"""
FitWit — Commerce Models (Transaction, Purchase, WardrobeItem)
"""
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    type = Column(String, nullable=False)
    description = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

class Purchase(Base):
    __tablename__ = "purchases"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("catalog.id"), nullable=False)
    price_paid = Column(Float, nullable=False)
    size_selected = Column(String, nullable=False)
    purchased_at = Column(DateTime, default=datetime.utcnow)

    item = relationship("ClothingItem")

class WardrobeItem(Base):
    __tablename__ = "wardrobe"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("catalog.id"), nullable=False)
    saved_at = Column(DateTime, default=datetime.utcnow)

    item = relationship("ClothingItem")
