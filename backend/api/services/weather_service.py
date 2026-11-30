import httpx
from typing import Dict, Any

MOCK_WEATHER = {
    "mumbai": {"temp": 32.0, "desc": "Humid and hot", "feel": "hot", "styles": ["sport", "casual"], "tip": "Keep it light — breathable fabrics and minimal layers are your best friend today."},
    "delhi": {"temp": 18.0, "desc": "Pleasant breeze", "feel": "mild", "styles": ["casual", "formal"], "tip": "A light jacket or sweater adds perfect warmth and style."},
    "london": {"temp": 12.0, "desc": "Light rain", "feel": "cool", "styles": ["formal", "casual"], "tip": "Layer up with a water-resistant coat and stylish boots."},
    "new york": {"temp": 22.0, "desc": "Sunny", "feel": "warm", "styles": ["streetwear", "casual"], "tip": "Sunglasses and breathable cotton outfits work wonders today."},
}

def get_weather_forecast(city: str) -> Dict[str, Any]:
    city_lower = city.strip().lower()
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
