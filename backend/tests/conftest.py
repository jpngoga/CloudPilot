import os
import tempfile
from pathlib import Path
import sys

BACKEND_DIRECTORY = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIRECTORY))

import pytest
from fastapi.testclient import TestClient

# Give automated tests their own temporary database.
TEST_DATABASE_DIRECTORY = tempfile.TemporaryDirectory(
    prefix="cloudpilot-tests-"
)

os.environ["DATABASE_URL"] = (
    f"sqlite:///{Path(TEST_DATABASE_DIRECTORY.name) / 'test.db'}"
)

# Import the application only after setting the test database.
from database import Base, engine
from main import app


@pytest.fixture
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=engine)