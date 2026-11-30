"""
FitWit — Commerce Service
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException
from app.models.user import User
from app.models.catalog import ClothingItem
from app.models.commerce import Purchase, WardrobeItem, Transaction
from typing import List

def purchase_item(db: Session, user: User, item_id: int, size_selected: str) -> Purchase:
    item = db.query(ClothingItem).filter(ClothingItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    if not item.in_stock:
        raise HTTPException(status_code=400, detail="Item is out of stock")
    if user.credits < item.price:
        raise HTTPException(status_code=400, detail="Insufficient wallet credits")

    user.credits -= item.price
    txn = Transaction(
        user_id=user.id,
        amount=-item.price,
        type="purchase",
        description=f"Purchased {item.name} ({size_selected})"
    )
    purchase = Purchase(
        user_id=user.id,
        item_id=item.id,
        price_paid=item.price,
        size_selected=size_selected
    )
    db.add(txn)
    db.add(purchase)
    db.commit()
    db.refresh(purchase)
    return purchase

def get_user_purchases(db: Session, user: User) -> List[Purchase]:
    return (
        db.query(Purchase)
        .filter(Purchase.user_id == user.id)
        .order_by(Purchase.purchased_at.desc())
        .all()
    )

def save_to_wardrobe(db: Session, user: User, item_id: int) -> WardrobeItem:
    item = db.query(ClothingItem).filter(ClothingItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    existing = (
        db.query(WardrobeItem)
        .filter(WardrobeItem.user_id == user.id, WardrobeItem.item_id == item_id)
        .first()
    )
    if existing:
        return existing

    w_item = WardrobeItem(user_id=user.id, item_id=item.id)
    db.add(w_item)
    db.commit()
    db.refresh(w_item)
    return w_item

def get_user_wardrobe(db: Session, user: User) -> List[WardrobeItem]:
    return (
        db.query(WardrobeItem)
        .filter(WardrobeItem.user_id == user.id)
        .order_by(WardrobeItem.saved_at.desc())
        .all()
    )
