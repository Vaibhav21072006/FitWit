# FitWit — Virtual Fashion Studio · Backend

A production-ready FastAPI backend powering the FitWit Virtual Fashion Studio application. Includes body scanning, AI styling, skin tone detection, catalog management, wallet/credits, and purchase system.

---

## 📁 Project Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI app, CORS, router registration
│   ├── config.py            # All settings (env-driven via pydantic-settings)
│   ├── database.py          # SQLAlchemy engine + session + Base
│   ├── dependencies.py      # Shared FastAPI deps: get_current_user, get_db
│   ├── models/
│   │   ├── user.py          # User ORM model
│   │   ├── catalog.py       # ClothingItem ORM model
│   │   └── commerce.py      # Transaction, Purchase, WardrobeItem models
│   ├── schemas/
│   │   ├── auth.py          # Register/Login/Token Pydantic schemas
│   │   ├── user.py          # UserProfile, UpdateProfile schemas
│   │   ├── scan.py          # MeasureResult, SkinToneResult schemas
│   │   └── commerce.py      # Catalog, Wallet, Purchase, Wardrobe, Stylist schemas
│   ├── services/
│   │   ├── auth_service.py      # Password hashing, JWT, register, login
│   │   ├── scanner_service.py   # MediaPipe body measurement + size engine
│   │   ├── skin_service.py      # OpenCV skin tone detection
│   │   ├── stylist_service.py   # Outfit recommendation engine + LLM note
│   │   ├── wallet_service.py    # Credit ledger operations
│   │   ├── commerce_service.py  # Purchase + wardrobe logic
│   │   └── weather_service.py   # Weather API + outfit suggestions
│   ├── routes/
│   │   ├── auth.py          # POST /auth/register, POST /auth/login
│   │   ├── users.py         # GET/PATCH /users/me
│   │   ├── scan.py          # POST /scan/measure, POST /scan/skin-tone
│   │   ├── catalog.py       # GET /catalog, GET /catalog/{id}
│   │   ├── wallet.py        # GET/POST /wallet, GET /wallet/history
│   │   ├── purchase.py      # POST/GET /purchase
│   │   ├── wardrobe.py      # GET /wardrobe, POST /wardrobe/save
│   │   ├── stylist.py       # POST /stylist/recommend, GET /stylist/score/{id}
│   │   └── weather.py       # GET /stylist/weather
│   └── utils/
│       └── seed.py          # Catalog seed data (20 items)
├── requirements.txt
├── .env.example
└── README.md
```

---

## ⚙️ Quick Start

### 1. Prerequisites

- Python 3.11+
- pip

### 2. Clone & install

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

> **Note:** `opencv-python-headless` and `mediapipe` are large packages (~400 MB).
> To run without computer vision, comment them out in `requirements.txt` —
> the scanner will automatically fall back to measurement estimation.

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env — at minimum, change SECRET_KEY
```

### 4. Run the server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The server starts at **http://localhost:8000**

- Interactive docs: **http://localhost:8000/docs**
- ReDoc: **http://localhost:8000/redoc**
- Health check: **http://localhost:8000/health**

On first start, the database is created and the catalog is automatically seeded with 20 demo items.

---

## 🗄️ Switch to PostgreSQL

1. Install: `pip install psycopg2-binary`
2. Update `.env`:
   ```
   DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/fitwit_db
   ```
3. Create the database: `createdb fitwit_db`
4. Restart the server — tables are auto-created.

---

## 🔐 Authentication

All protected endpoints require a JWT Bearer token:

```
Authorization: Bearer <your_token>
```

Tokens are returned from `/auth/register` and `/auth/login`.

---

## 📡 API Reference & cURL Examples

### Auth

#### Register
```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex Kumar","email":"alex@fitwit.style","password":"Secure1234"}'
```

Response:
```json
{
  "access_token": "eyJhbGci...",
  "token_type": "bearer",
  "user_id": 1,
  "name": "Alex Kumar",
  "credits": 500
}
```

#### Login
```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alex@fitwit.style","password":"Secure1234"}'
```

---

### User Profile

#### Get Profile
```bash
curl http://localhost:8000/users/me \
  -H "Authorization: Bearer $TOKEN"
```

#### Update Profile
```bash
curl -X PATCH http://localhost:8000/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"skin_tone":"tan","preferences":{"preferred_styles":["casual","streetwear"]}}'
```

---

### Body Scanner

#### Measure Body
```bash
# Encode image to base64 first:
B64=$(base64 -w 0 /path/to/full_body_photo.jpg)

curl -X POST http://localhost:8000/scan/measure \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"image_base64\":\"$B64\",\"known_height_cm\":175}"
```

Response:
```json
{
  "height_cm": 175.0,
  "chest_cm": 92.5,
  "waist_cm": 78.2,
  "hips_cm": 96.0,
  "shoulders_cm": 43.1,
  "body_type": "mesomorph",
  "confidence": 0.87,
  "size_recommendation": {
    "size": "M",
    "confidence": 89,
    "note": "Excellent fit — M matches your body closely.",
    "alternatives": ["L (72%)", "S (61%)"]
  },
  "method": "mediapipe"
}
```

#### Detect Skin Tone
```bash
B64=$(base64 -w 0 /path/to/face_photo.jpg)

curl -X POST http://localhost:8000/scan/skin-tone \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"image_base64\":\"$B64\"}"
```

Response:
```json
{
  "tone": "medium",
  "hex_color": "#d4a574",
  "palette": ["#e67e22","#c0392b","#16a085","#f39c12","#8e44ad"],
  "tip": "Rich warm shades and bold colours work wonderfully for you.",
  "confidence": 0.82
}
```

---

### Catalog

#### List All Items
```bash
curl "http://localhost:8000/catalog"
```

#### Filter by Style + Skin Tone
```bash
curl "http://localhost:8000/catalog?style=casual&skin_tone=medium&size=M"
```

#### Get Single Item
```bash
curl "http://localhost:8000/catalog/1"
```

---

### Wallet

#### Check Balance
```bash
curl http://localhost:8000/wallet \
  -H "Authorization: Bearer $TOKEN"
```

#### Add Credits
```bash
curl -X POST http://localhost:8000/wallet/add \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount": 500}'
```

#### Transaction History
```bash
curl "http://localhost:8000/wallet/history?limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

---

### Purchase

#### Buy an Item
```bash
curl -X POST http://localhost:8000/purchase \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"item_id": 1, "size_selected": "M"}'
```

Response:
```json
{
  "id": 1,
  "item_id": 1,
  "price_paid": 120,
  "size_selected": "M",
  "purchased_at": "2025-01-15T10:30:00Z"
}
```

#### Purchase History
```bash
curl http://localhost:8000/purchase \
  -H "Authorization: Bearer $TOKEN"
```

---

### Wardrobe

#### View Wardrobe
```bash
curl http://localhost:8000/wardrobe \
  -H "Authorization: Bearer $TOKEN"
```

#### Save Item (Wishlist)
```bash
curl -X POST http://localhost:8000/wardrobe/save \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"item_id": 3}'
```

---

### AI Stylist

#### Get Outfit Recommendations
```bash
curl -X POST http://localhost:8000/stylist/recommend \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "occasion": "party",
    "skin_tone": "medium",
    "max_price": 300
  }'
```

Response:
```json
{
  "outfits": [
    {
      "title": "Night Shift",
      "description": "Bold and expressive outfits that make you the room.",
      "occasion": "party",
      "pieces": [
        {
          "slot": "top",
          "item": { "id": 6, "name": "Sequin Party Blazer", "price": 280 },
          "size_suggestion": "M"
        },
        {
          "slot": "bottom",
          "item": { "id": 13, "name": "Satin Wide-Leg Trousers", "price": 190 },
          "size_suggestion": "M"
        },
        {
          "slot": "shoes",
          "item": { "id": 19, "name": "Metallic Stiletto Heels", "price": 220 }
        }
      ],
      "total_price": 690,
      "style_score": 87,
      "tips": ["Experiment with bold colours — tonight is the night."]
    }
  ],
  "ai_note": null
}
```

#### Get Item Outfit Score
```bash
curl http://localhost:8000/stylist/score/6 \
  -H "Authorization: Bearer $TOKEN"
```

---

### Weather Stylist

#### Weather-Based Suggestions
```bash
curl "http://localhost:8000/stylist/weather?city=Mumbai" \
  -H "Authorization: Bearer $TOKEN"
```

Response:
```json
{
  "city": "Mumbai",
  "temperature_c": 32.0,
  "weather_desc": "Humid and hot",
  "season_feel": "hot",
  "suggested_styles": ["sport", "casual"],
  "outfit_tip": "Keep it light — breathable fabrics and minimal layers are your best friend today.",
  "items": [...]
}
```

---

## 🧪 Running Tests

```bash
pytest -v
```

---

## 🌐 API Endpoints Summary

| Method | Endpoint                  | Auth | Description                        |
|--------|---------------------------|------|------------------------------------|
| GET    | /health                   | No   | Health check                       |
| POST   | /auth/register            | No   | Register new user                  |
| POST   | /auth/login               | No   | Login, get JWT                     |
| GET    | /users/me                 | Yes  | Get user profile                   |
| PATCH  | /users/me                 | Yes  | Update profile                     |
| POST   | /scan/measure             | Yes  | Body measurement scan              |
| POST   | /scan/skin-tone           | Yes  | Skin tone detection                |
| GET    | /catalog                  | No   | List catalog (filterable)          |
| GET    | /catalog/{id}             | No   | Single item detail                 |
| GET    | /wallet                   | Yes  | Credit balance                     |
| POST   | /wallet/add               | Yes  | Add credits                        |
| GET    | /wallet/history           | Yes  | Transaction history                |
| POST   | /purchase                 | Yes  | Purchase an item                   |
| GET    | /purchase                 | Yes  | Purchase history                   |
| GET    | /wardrobe                 | Yes  | View wardrobe                      |
| POST   | /wardrobe/save            | Yes  | Save item to wardrobe              |
| POST   | /stylist/recommend        | Yes  | AI outfit recommendations          |
| GET    | /stylist/score/{id}       | Yes  | Item outfit score for user         |
| GET    | /stylist/weather          | Yes  | Weather-based outfit suggestions   |

---

## 🔮 Enabling AI Features

### 1. Anthropic Claude AI Styling Notes

Set `ANTHROPIC_API_KEY` in `.env` and uncomment `anthropic` in `requirements.txt`.
The `/stylist/recommend` endpoint will then return a personalised `ai_note`.

### 2. Real Weather Data

Set `OPENWEATHER_API_KEY` in `.env` (free tier at openweathermap.org).
Without it, `/stylist/weather` returns realistic mock data for common cities.

---

## 🏗️ Production Checklist

- [ ] Change `SECRET_KEY` to a random 32-byte hex string
- [ ] Switch `DATABASE_URL` to PostgreSQL
- [ ] Remove `"*"` from `ALLOWED_ORIGINS` — list your frontend domain only
- [ ] Set `DEBUG=false`
- [ ] Run behind a reverse proxy (nginx / Caddy) with HTTPS
- [ ] Add rate limiting (e.g. `slowapi`)
- [ ] Set up database backups
- [ ] Monitor with Sentry or similar

---

## 🛠 Technology Stack

| Layer          | Technology                          |
|----------------|-------------------------------------|
| Framework      | FastAPI 0.115                       |
| Server         | Uvicorn (ASGI)                      |
| ORM            | SQLAlchemy 2.0                      |
| Database       | SQLite (dev) / PostgreSQL (prod)    |
| Auth           | JWT via python-jose + bcrypt        |
| Body Scanning  | MediaPipe + OpenCV                  |
| Skin Detection | OpenCV (YCrCb + HSV + K-means)      |
| AI Styling     | Anthropic Claude API (optional)     |
| Weather        | OpenWeatherMap API (optional)       |
| Validation     | Pydantic v2                         |
| HTTP Client    | httpx                               |
