from datetime import datetime

from sqlalchemy import Column, DateTime, Integer, String
from database import Base


class Deployment(Base):
    __tablename__ = "deployments"

    id = Column(Integer, primary_key=True, index=True)
    project_name = Column(String, nullable=False)
    image = Column(String, nullable=False)
    container_name = Column(String, nullable=False)
    container_id = Column(String, nullable=True)
    status = Column(String, nullable=False, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)