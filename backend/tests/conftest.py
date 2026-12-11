import os
import tempfile
from pathlib import Path
import sys

BACKEND_DIRECTORY = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIRECTORY))

TEST_DATABASE_DIRECTORY = tempfile.TemporaryDirectory(
    prefix="cloudpilot-tests-"
)

os.environ["DATABASE_URL"] = (
    f"sqlite:///{Path(TEST_DATABASE_DIRECTORY.name) / 'test.db'}"
)
os.environ["JWT_SECRET_KEY"] = "cloudpilot-test-secret-key-for-ci-only-2026"

import pytest
from fastapi.testclient import TestClient

from database import Base, engine, SessionLocal
from models import User
from main import app, create_access_token, password_hash


@pytest.fixture
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        user = User(
            email="testadmin@cloudpilot.local",
            full_name="Test Administrator",
            hashed_password=password_hash.hash("TestPassword123!"),
            role="admin",
            is_active=True,
        )
        db.add(user)
        db.commit()
    finally:
        db.close()

    token = create_access_token("testadmin@cloudpilot.local")

    with TestClient(app) as test_client:
        test_client.headers.update({
            "Authorization": f"Bearer {token}"
        })
        yield test_client

    Base.metadata.drop_all(bind=engine)
