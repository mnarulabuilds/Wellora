"""Shared fixtures: every test gets its own throwaway SQLite database."""

import pytest
from fastapi.testclient import TestClient

from wellora.core.config import settings
from wellora.core.rate_limit import reset_rate_limits
from wellora.db.seed import init_db
from wellora.main import app


@pytest.fixture(autouse=True)
def isolated_db(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "db_path", tmp_path / "test.db")
    monkeypatch.setattr(settings, "seed_demo_data", False)
    reset_rate_limits()
    init_db()
    yield settings.db_path
    reset_rate_limits()


@pytest.fixture
def raw_client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def auth(raw_client):
    res = raw_client.post("/auth/bootstrap")
    assert res.status_code == 200
    payload = res.json()
    raw_client.headers["Authorization"] = f"Bearer {payload['token']}"
    return payload


@pytest.fixture
def client(raw_client, auth):
    return raw_client


@pytest.fixture
def user_id(auth) -> str:
    return auth["user_id"]


@pytest.fixture
def other_auth(raw_client):
    """A second device. Uses a fresh client so the primary fixture headers stay intact."""
    with TestClient(app) as other:
        res = other.post("/auth/bootstrap")
        assert res.status_code == 200
        payload = res.json()
        other.headers["Authorization"] = f"Bearer {payload['token']}"
        yield other, payload


@pytest.fixture
def profile_payload(user_id):
    return {
        "user_id": user_id,
        "name": "Asha Rao",
        "age": 30,
        "weight": 70.0,
        "height": 170.0,
        "gender": "female",
        "activity_level": "moderate",
        "dietary_preferences": ["vegetarian"],
        "health_goals": ["weight_loss"],
        "target_calories": 1800,
        "target_steps": 9000,
        "target_water": 2.5,
        "target_workout_minutes": 30,
    }


@pytest.fixture
def saved_profile(client, profile_payload):
    res = client.post("/users/profile", json=profile_payload)
    assert res.status_code == 200
    return res.json()["profile"]
