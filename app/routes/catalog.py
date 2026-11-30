"""
FitWit — Catalog Router
"""
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.catalog import ClothingItem
from app.schemas.commerce import ClothingItemOut

router = APIRouter()

@router.get("", response_model=List[ClothingItemOut])
def list_catalog(
    gender: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    style: Optional[str] = Query(None),
    skin_tone: Optional[str] = Query(None),
    size: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(ClothingItem)
    if gender and gender.lower() != "all":
        query = query.filter(ClothingItem.gender.in_([gender.lower(), "unisex"]))
    if category and category.lower() != "all":
        query = query.filter(ClothingItem.category == category.lower())
    if style and style.lower() != "all":
        query = query.filter(ClothingItem.style == style.lower())
    if search:
        query = query.filter(ClothingItem.name.ilike(f"%{search}%"))

    items = query.all()

    if skin_tone:
        items = [i for i in items if not i.skin_tone_match or skin_tone.lower() in [s.lower() for s in i.skin_tone_match]]
    if size:
        items = [i for i in items if not i.available_sizes or size.upper() in [s.upper() for s in i.available_sizes]]

    return items

@router.get("/{item_id}", response_model=ClothingItemOut)
def get_catalog_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(ClothingItem).filter(ClothingItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item
