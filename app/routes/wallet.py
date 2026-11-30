"""
FitWit — Wallet Router
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.commerce import WalletAddRequest, WalletResponse, TransactionOut
from app.services.wallet_service import get_wallet_balance, add_credits, get_transaction_history

router = APIRouter()

@router.get("", response_model=WalletResponse)
def wallet_balance(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_wallet_balance(db, current_user)

@router.post("/add", response_model=WalletResponse)
def deposit_credits(
    req: WalletAddRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return add_credits(db, current_user, req.amount)

@router.get("/history", response_model=List[TransactionOut])
def history(
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_transaction_history(db, current_user, limit=limit)
