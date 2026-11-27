from typing import List, Optional

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from db import get_db
from service.fruit_service import FruitService
from utils.schema import FruitCreate, FruitUpdate, FruitResponse, InventorySummary

router = APIRouter(prefix="/fruits", tags=["Fruit"])


@router.get("", response_model=List[FruitResponse])
def get_all_fruits(
    search: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
):
    return FruitService(db).get_fruits(search, category)


@router.get("/summary", response_model=InventorySummary)
def get_summary(db: Session = Depends(get_db)):
    return FruitService(db).get_summary()


@router.get("/{sku}", response_model=FruitResponse)
def get_one_fruit(sku: str, db: Session = Depends(get_db)):
    return FruitService(db).get_fruit(sku)


@router.post("", response_model=FruitResponse, status_code=status.HTTP_201_CREATED)
def add_fruit(payload: FruitCreate, db: Session = Depends(get_db)):
    return FruitService(db).add_fruit(payload)


@router.patch("/{sku}", response_model=FruitResponse)
def update_fruit(sku: str, payload: FruitUpdate, db: Session = Depends(get_db)):
    return FruitService(db).update_fruit(sku, payload)


@router.delete("/{sku}", status_code=status.HTTP_204_NO_CONTENT)
def delete_fruit(sku: str, db: Session = Depends(get_db)):
    FruitService(db).delete_fruit(sku)