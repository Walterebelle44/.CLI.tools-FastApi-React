from sqlalchemy import Column, Integer, String, Boolean

from .database import Base


class Item(Base):
    """Example resource — replace with your own domain models."""

    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True, default="")
    done = Column(Boolean, nullable=False, default=False)
{{AUTH_MODEL}}