"""
FitWit — Weather Stylist Service
"""
import httpx
from typing import Dict, Any, List
from app.config import settings

MOCK_WEATHER = {
    "mumbai": {"temp": 32.0, "desc": "Humid and hot", "feel": "hot", "styles": ["sport", "casual"], "tip": "Keep it light — breathable fabrics and minimal layers are your best friend today."},
    "delhi": {"temp": 18.0, "desc": "Pleasant breeze", "feel": "mild", "styles": ["casual", "formal"], "tip": "A light jacket or sweater adds perfect warmth and style."},
    "london": {"temp": 12.0, "desc": "Light rain", "feel": "cool", "styles": ["formal", "casual"], "tip": "Layer up with a water-resistant coat and stylish boots."},
    "new york": {"temp": 22.0, "desc": "Sunny", "feel": "warm", "styles": ["streetwear", "casual"], "tip": "Sunglasses and breathable cotton outfits work wonders today."},
}

async def get_weather_forecast(city: str) -> Dict[str, Any]:
    city_lower = city.strip().lower()

    if settings.OPENWEATHER_API_KEY:
        try:
            async with httpx.AsyncClient() as client:
                url = f"https://api.openweathermap.org/data/2.5/weather?q={city}&appid={settings.OPENWEATHER_API_KEY}&units=metric"
                resp = await client.get(url, timeout=5.0)
                if resp.status_code == 200:
                    data = resp.json()
                    temp = data["main"]["temp"]
                    desc = data["weather"][0]["description"].capitalize()

                    if temp > 28:
                        feel = "hot"
                        styles = ["sport", "casual"]
                        tip = "Keep it light — breathable fabrics and minimal layers are your best friend today."
                    elif temp > 18:
                        feel = "warm"
                        styles = ["casual", "streetwear"]
                        tip = "Ideal weather for comfortable layers and versatile outfits."
                    elif temp > 10:
                        feel = "mild"
                        styles = ["casual", "formal"]
                        tip = "A jacket or light coat completes your look and keeps you cozy."
                    else:
                        feel = "cold"
                        styles = ["formal", "casual"]
                        tip = "Bundle up with premium knitwear, coats, and stylish boots."

                    return {
                        "city": city.title(),
                        "temperature_c": round(temp, 1),
                        "weather_desc": desc,
                        "season_feel": feel,
                        "suggested_styles": styles,
                        "outfit_tip": tip
                    }
        except Exception:
            pass

    mock = MOCK_WEATHER.get(city_lower, {
        "temp": 24.0,
        "desc": "Partly cloudy",
        "feel": "pleasant",
        "styles": ["casual", "streetwear"],
        "tip": "Great weather for smart-casual styling!"
    })

    return {
        "city": city.title(),
        "temperature_c": mock["temp"],
        "weather_desc": mock["desc"],
        "season_feel": mock["feel"],
        "suggested_styles": mock["styles"],
        "outfit_tip": mock["tip"]
    }
