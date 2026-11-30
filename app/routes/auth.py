"""
FitWit — Auth Router
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.auth import UserRegister, UserLogin, Token
from app.services.auth_service import register_user, login_user

router = APIRouter()

@router.post("/register", response_model=Token)
def register(req: UserRegister, db: Session = Depends(get_db)):
    return register_user(db, req)

@router.post("/login", response_model=Token)
def login(req: UserLogin, db: Session = Depends(get_db)):
    return login_user(db, req)
