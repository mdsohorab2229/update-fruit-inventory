from sqlalchemy import Column, Integer, String, Float
from db import base


class Fruits(base):
    __tablename__ = "fruits"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(50), nullable=False)
    origin = Column(String(100), nullable=False)
    sku = Column(String(20), unique=True, index=True, nullable=False)   # e.g. "APL-001"
    quantity_kg = Column(Float, nullable=False, default=0)
    price_per_kg = Column(Float, nullable=False)
    reorder_level = Column(Float, nullable=False, default=10)