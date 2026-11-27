from fastapi import HTTPException
from sqlalchemy.orm import Session

from model.fruit import Fruits
from repository.fruit_repository import FruitRepository
from utils.schema import FruitCreate, FruitUpdate, FruitResponse, InventorySummary


def get_status(quantity_kg: float, reorder_level: float) -> str:
    if quantity_kg <= 0:
        return "Out of Stock"
    if quantity_kg <= reorder_level:
        return "Low Stock"
    return "In Stock"


class FruitService:
    def __init__(self, db: Session):
        self.fruit_repository = FruitRepository(db)

    def make_response(self, fruit: Fruits) -> FruitResponse:
        return FruitResponse(
            id=fruit.id,
            name=fruit.name,
            category=fruit.category,
            origin=fruit.origin,
            sku=fruit.sku,
            quantity_kg=fruit.quantity_kg,
            price_per_kg=fruit.price_per_kg,
            reorder_level=fruit.reorder_level,
            total_value=round(fruit.quantity_kg * fruit.price_per_kg, 2),
            status=get_status(fruit.quantity_kg, fruit.reorder_level),
        )

    def find_fruit_or_404(self, sku: str) -> Fruits:
        fruit = self.fruit_repository.get_fruit_by_sku(sku)
        if fruit is None:
            raise HTTPException(status_code=404, detail=f"No fruit found with SKU {sku}")
        return fruit

    def get_fruits(self, search: str = None, category: str = None):
        fruits = self.fruit_repository.get_all_fruits(search, category)
        return [self.make_response(fruit) for fruit in fruits]

    def get_fruit(self, sku: str):
        return self.make_response(self.find_fruit_or_404(sku))

    def get_summary(self) -> InventorySummary:
        items = self.get_fruits()
        return InventorySummary(
            total_fruits=len(items),
            total_value=round(sum(i.total_value for i in items), 2),
            low_stock_count=sum(1 for i in items if i.status in ("Low Stock", "Out of Stock")),
        )

    def add_fruit(self, payload: FruitCreate):
        if self.fruit_repository.get_fruit_by_sku(payload.sku):
            raise HTTPException(status_code=409, detail=f"SKU {payload.sku} already exists")

        fruit = Fruits(**payload.model_dump())
        self.fruit_repository.create_fruit(fruit)
        return self.make_response(fruit)

    def update_fruit(self, sku: str, payload: FruitUpdate):
        fruit = self.find_fruit_or_404(sku)

        for field, value in payload.model_dump(exclude_none=True).items():
            setattr(fruit, field, value)

        self.fruit_repository.update_fruit(fruit)
        return self.make_response(fruit)

    def delete_fruit(self, sku: str):
        fruit = self.find_fruit_or_404(sku)
        self.fruit_repository.delete_fruit(fruit)