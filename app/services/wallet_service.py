"""
FitWit — Wallet Service
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException
from app.models.user import User
from app.models.commerce import Transaction
from typing import List, Dict, Any

def get_wallet_balance(db: Session, user: User) -> Dict[str, Any]:
    return {"balance": user.credits, "credits": user.credits, "user_id": user.id}

def add_credits(db: Session, user: User, amount: float) -> Dict[str, Any]:
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")

    user.credits += amount
    txn = Transaction(
        user_id=user.id,
        amount=amount,
        type="add",
        description=f"Added {amount} credits to wallet"
    )
    db.add(txn)
    db.commit()
    db.refresh(user)
    return {"balance": user.credits, "credits": user.credits, "user_id": user.id}

def get_transaction_history(db: Session, user: User, limit: int = 10) -> List[Transaction]:
    return (
        db.query(Transaction)
        .filter(Transaction.user_id == user.id)
        .order_by(Transaction.timestamp.desc())
        .limit(limit)
        .all()
    )
