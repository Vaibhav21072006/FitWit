"""
FitWit — Weather Stylist Router
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.catalog import ClothingItem
from app.services.weather_service import get_weather_forecast

router = APIRouter()

@router.get("/weather")
async def weather_stylist(
    city: str = Query("Mumbai"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    forecast = await get_weather_forecast(city)
    styles = forecast.get("suggested_styles", ["casual"])

    items = (
        db.query(ClothingItem)
        .filter(ClothingItem.style.in_(styles))
        .limit(6)
        .all()
    )
    forecast["items"] = items
    return forecast
